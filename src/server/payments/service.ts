import { randomUUID } from "crypto";
import type { PaymentAttempt } from "@prisma/client";
import {
  AED_PER_USD,
  GATEWAYS,
  TEST_PROVIDER_SUFFIX,
  gatewayName,
  isGatewayId,
  type GatewayId,
  type GatewayInfo,
} from "@/lib/payment-gateways";
import { prisma } from "@/server/db";
import { assertContractReadyForPayment, money, refreshInvoice } from "@/server/finance";
import { ApiError } from "@/server/http";
import { currentAppBase } from "@/server/pickup";
import { GatewayError, gatewayAdapters } from "@/server/payments/gateways";

export type AvailableGateway = GatewayInfo & { mode: "live" | "sandbox" | "simulated" };

/**
 * Simulated payments collect no money, so a production server only allows them
 * when PAYMENTS_TEST_MODE=on is set on purpose.
 */
export function simulationAllowed() {
  const setting = (process.env.PAYMENTS_TEST_MODE ?? "").trim().toLowerCase();
  if (setting === "on") return true;
  return process.env.NODE_ENV !== "production" && setting !== "off";
}

export function availableGateways(): AvailableGateway[] {
  return GATEWAYS.flatMap((gateway): AvailableGateway[] => {
    const adapter = gatewayAdapters[gateway.id];
    if (adapter.isConfigured()) {
      if (!adapter.isSandbox()) return [{ ...gateway, mode: "live" }];
      // Sandbox cards are free to use, so they follow the same rule as simulated payments.
      return simulationAllowed() ? [{ ...gateway, mode: "sandbox" }] : [];
    }
    return simulationAllowed() ? [{ ...gateway, mode: "simulated" }] : [];
  });
}

export function chargeFor(gateway: GatewayInfo, amountAed: number) {
  return gateway.currency === "USD" ? money(amountAed / AED_PER_USD) : money(amountAed);
}

export function resultPath(bookingId: string, attemptId: string) {
  return `/rentals/booking/${bookingId}/pay/result?attempt=${attemptId}`;
}

function logGatewayError(message: string, attemptId: string, error: unknown) {
  console.error(message, attemptId, error, error instanceof GatewayError ? error.body : "");
}

export async function startPayment(actorId: string, bookingId: string, gatewayId: string) {
  const gateway = availableGateways().find((item) => item.id === gatewayId);
  if (!gateway) throw new ApiError("Choose a payment method.", 400);

  const invoice = await prisma.invoice.findUnique({
    where: { bookingId },
    include: { booking: true },
  });
  if (!invoice) throw new ApiError("Invoice not found", 404);
  if (invoice.booking.renterId !== actorId) throw new ApiError("Forbidden", 403);
  if (invoice.status === "void" || invoice.booking.status === 2) {
    throw new ApiError("This booking was cancelled.", 400);
  }
  await assertContractReadyForPayment(bookingId, true);

  // An earlier payment may have gone through in a tab the renter closed.
  await reconcilePendingAttempts(invoice.id);
  const fresh = await prisma.invoice.findUniqueOrThrow({ where: { id: invoice.id } });
  const balance = money(fresh.totalAed - fresh.paidAed);
  if (balance <= 0) return `/rentals/booking/${bookingId}`;

  const attemptId = randomUUID();
  const simulated = gateway.mode === "simulated";
  const chargeAmount = chargeFor(gateway, balance);
  await prisma.paymentAttempt.create({
    data: {
      id: attemptId,
      invoiceId: invoice.id,
      gateway: gateway.id,
      simulated,
      amountAed: balance,
      chargeCurrency: gateway.currency,
      chargeAmount,
      gatewayRef: simulated ? `TEST-${attemptId}` : null,
    },
  });

  if (simulated) return `/rentals/booking/${bookingId}/pay/test?attempt=${attemptId}`;

  try {
    const base = await currentAppBase();
    const returnUrl = `${base}/api/payments/return/${attemptId}`;
    const { ref, url } = await gatewayAdapters[gateway.id].create({
      attemptId,
      amount: chargeAmount,
      currency: gateway.currency,
      description: `Car rental invoice ${invoice.number}`,
      customerName: invoice.booking.bookerName,
      customerEmail: invoice.booking.bookerEmail,
      customerPhone: invoice.booking.bookerPhone,
      returnUrl,
      cancelUrl: `${returnUrl}?outcome=cancelled`,
      webhookUrl: `${base}/api/payments/webhook/${gateway.id}`,
    });
    await prisma.paymentAttempt.update({ where: { id: attemptId }, data: { gatewayRef: ref } });
    return url;
  } catch (error) {
    logGatewayError(`Could not start a ${gateway.name} payment`, attemptId, error);
    await closeAttempt(attemptId, "failed", `${gateway.name} could not be reached. You were not charged.`);
    return resultPath(bookingId, attemptId);
  }
}

async function closeAttempt(id: string, status: "failed" | "cancelled", failureReason: string | null) {
  await prisma.paymentAttempt.updateMany({
    where: { id, status: { not: "succeeded" } },
    data: { status, failureReason, completedAt: new Date() },
  });
}

/** Safe to run more than once: the payment reuses the attempt id, which is unique. */
async function settleAttempt(attempt: PaymentAttempt, transactionId: string) {
  try {
    await prisma.rentalPayment.create({
      data: {
        id: attempt.id,
        invoiceId: attempt.invoiceId,
        amountAed: attempt.amountAed,
        method: attempt.gateway === "paypal" ? "paypal" : "card",
        status: "completed",
        provider: attempt.simulated ? `${attempt.gateway}${TEST_PROVIDER_SUFFIX}` : attempt.gateway,
        reference: attempt.gatewayRef ?? transactionId,
        transactionId,
        note: attempt.simulated
          ? "Simulated payment. No money was collected."
          : `Paid online with ${gatewayName(attempt.gateway)} (${attempt.chargeCurrency} ${attempt.chargeAmount.toFixed(2)}).`,
      },
    });
  } catch (error) {
    if ((error as { code?: string }).code !== "P2002") throw error;
  }

  await refreshInvoice(attempt.invoiceId);
  await prisma.paymentAttempt.update({
    where: { id: attempt.id },
    data: { status: "succeeded", transactionId, failureReason: null, completedAt: new Date() },
  });
}

/** Asks the gateway what happened. Nothing sent by the browser or a webhook is trusted as proof. */
export async function reconcileAttempt(attemptId: string, customerCancelled = false) {
  const attempt = await prisma.paymentAttempt.findUnique({
    where: { id: attemptId },
    include: { invoice: { select: { bookingId: true } } },
  });
  if (!attempt) return null;

  const { bookingId } = attempt.invoice;
  if (
    attempt.status === "succeeded" ||
    attempt.simulated ||
    !attempt.gatewayRef ||
    !isGatewayId(attempt.gateway) ||
    !gatewayAdapters[attempt.gateway].isConfigured()
  ) {
    return { bookingId };
  }

  const result = await gatewayAdapters[attempt.gateway].verify(attempt.gatewayRef, {
    attemptId,
    customerCancelled,
  });

  if (result.state === "paid") {
    const matches =
      result.currency?.toUpperCase() === attempt.chargeCurrency &&
      Math.abs((result.amount ?? 0) - attempt.chargeAmount) < 0.01;
    if (matches) {
      await settleAttempt(attempt, result.transactionId ?? attempt.gatewayRef);
    } else {
      console.error("Payment amount does not match the invoice", attemptId, result);
      await prisma.paymentAttempt.update({
        where: { id: attemptId },
        data: { failureReason: "The paid amount does not match the invoice. Contact the rental desk." },
      });
    }
  } else if (result.state === "failed") {
    await closeAttempt(attemptId, "failed", result.reason ?? null);
  } else if (result.state === "cancelled" || customerCancelled) {
    await closeAttempt(attemptId, "cancelled", null);
  }

  return { bookingId };
}

export async function reconcilePendingAttempts(invoiceId: string) {
  const attempts = await prisma.paymentAttempt.findMany({
    where: { invoiceId, status: "pending", simulated: false, gatewayRef: { not: null } },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: { id: true },
  });
  for (const attempt of attempts) {
    try {
      await reconcileAttempt(attempt.id);
    } catch (error) {
      logGatewayError("Could not check a pending payment", attempt.id, error);
    }
  }
}

export async function bookingIdForAttempt(attemptId: string) {
  const attempt = await prisma.paymentAttempt.findUnique({
    where: { id: attemptId },
    select: { invoice: { select: { bookingId: true } } },
  });
  return attempt?.invoice.bookingId ?? null;
}

export async function getAttemptForBooking(bookingId: string, attemptId: string) {
  return prisma.paymentAttempt.findFirst({
    where: { id: attemptId, invoice: { bookingId } },
    include: { invoice: { select: { id: true, number: true } } },
  });
}

/** Reloads an unfinished attempt from the gateway before it is shown to the renter. */
export async function refreshAttemptForBooking(bookingId: string, attemptId: string) {
  const attempt = await getAttemptForBooking(bookingId, attemptId);
  if (attempt?.status !== "pending" || attempt.simulated) return attempt;
  try {
    await reconcileAttempt(attempt.id);
  } catch (error) {
    logGatewayError("Could not check a payment", attempt.id, error);
  }
  return getAttemptForBooking(bookingId, attemptId);
}

export async function completeSimulatedPayment(
  actorId: string,
  attemptId: string,
  outcome: "approve" | "decline" | "cancel"
) {
  if (!simulationAllowed()) throw new ApiError("Test payments are turned off.", 403);

  const attempt = await prisma.paymentAttempt.findUnique({
    where: { id: attemptId },
    include: { invoice: { include: { booking: true } } },
  });
  if (!attempt || !attempt.simulated) throw new ApiError("Payment not found", 404);
  if (attempt.invoice.booking.renterId !== actorId) throw new ApiError("Forbidden", 403);

  const { bookingId } = attempt.invoice;
  if (attempt.status === "pending") {
    if (outcome === "approve") {
      const balance = money(attempt.invoice.totalAed - attempt.invoice.paidAed);
      if (attempt.invoice.status === "void" || attempt.amountAed > balance + 0.009) {
        await closeAttempt(attemptId, "failed", "This invoice no longer has that balance due.");
      } else {
        await settleAttempt(attempt, `TEST-${attemptId.slice(0, 8).toUpperCase()}`);
      }
    } else if (outcome === "decline") {
      await closeAttempt(attemptId, "failed", "The bank declined the card (test).");
    } else {
      await closeAttempt(attemptId, "cancelled", null);
    }
  }
  return resultPath(bookingId, attemptId);
}

const ATTEMPT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Finds our attempt id in a webhook body. It is only used to decide which payment to look up. */
export function attemptIdFromWebhook(gateway: GatewayId, raw: string) {
  let candidate: unknown;
  try {
    if (gateway === "telr" && !raw.trimStart().startsWith("{")) {
      candidate = new URLSearchParams(raw).get("tran_cartid");
    } else {
      const body = JSON.parse(raw);
      candidate = {
        stripe: body?.data?.object?.client_reference_id ?? body?.data?.object?.metadata?.attemptId,
        paypal: body?.resource?.custom_id ?? body?.resource?.purchase_units?.[0]?.custom_id,
        telr: body?.order?.cartid ?? body?.tran_cartid,
        paytabs: body?.cart_id,
        ngenius: body?.order?.merchantOrderReference,
      }[gateway];
    }
  } catch {
    return null;
  }
  return typeof candidate === "string" && ATTEMPT_ID.test(candidate) ? candidate : null;
}

export async function reconcileFromWebhook(gateway: GatewayId, attemptId: string) {
  const attempt = await prisma.paymentAttempt.findFirst({
    where: { id: attemptId, gateway },
    select: { id: true },
  });
  if (attempt) await reconcileAttempt(attempt.id);
}
