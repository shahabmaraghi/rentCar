"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { actionClient, ActionError } from "@/lib/safe-action";
import {
  applyInvoiceCharges,
  getInvoiceForActor,
  recordPayment,
  refundPayment,
  updateDeposit,
} from "@/server/finance";
import { saveTarsIds, syncRentalCharges } from "@/server/rta-charges";
import { revalidatePath } from "next/cache";
import { z } from "zod";

async function actorId() {
  const session = await getServerSession(authOptions);
  if (!session?.user.id) {
    throw new ActionError("Sign in to continue.", 401);
  }
  return session.user.id;
}

const paymentSchema = z.object({
  invoiceId: z.string(),
  amountAed: z.coerce.number().positive("Enter a payment amount"),
  method: z.enum(["cash", "card", "bank_transfer"]),
  reference: z.string().max(80).optional(),
  transactionId: z.string().max(80).optional(),
});

export const recordPaymentAction = actionClient
  .inputSchema(paymentSchema)
  .action(async ({ parsedInput }) => {
    try {
      await recordPayment(await actorId(), parsedInput);
    } catch (error) {
      throw new ActionError(error instanceof Error ? error.message : "Payment failed.", 400);
    }
    revalidatePath("/dashboard/finance");
    revalidatePath(`/dashboard/finance/invoices/${parsedInput.invoiceId}`);
    return { ok: true };
  });

const depositSchema = z.object({
  invoiceId: z.string(),
  action: z.enum(["release", "capture"]),
});

export const updateDepositAction = actionClient
  .inputSchema(depositSchema)
  .action(async ({ parsedInput }) => {
    try {
      await updateDeposit(await actorId(), parsedInput.invoiceId, parsedInput.action);
    } catch (error) {
      throw new ActionError(error instanceof Error ? error.message : "Deposit update failed.", 400);
    }
    revalidatePath(`/dashboard/finance/invoices/${parsedInput.invoiceId}`);
    revalidatePath("/dashboard/finance");
    return { ok: true };
  });

const refundSchema = z.object({
  paymentId: z.string(),
  invoiceId: z.string(),
  amountAed: z.coerce.number().positive("Enter a refund amount"),
  reason: z.string().min(2, "Add a short reason"),
});

export const refundPaymentAction = actionClient
  .inputSchema(refundSchema)
  .action(async ({ parsedInput }) => {
    try {
      await refundPayment(await actorId(), parsedInput);
    } catch (error) {
      throw new ActionError(error instanceof Error ? error.message : "Refund failed.", 400);
    }
    revalidatePath(`/dashboard/finance/invoices/${parsedInput.invoiceId}`);
    revalidatePath("/dashboard/finance");
    return { ok: true };
  });

const chargesSchema = z.object({
  invoiceId: z.string(),
  contractDid: z.string().max(80),
  vehicleDid: z.string().max(80),
});

export const syncChargesAction = actionClient
  .inputSchema(chargesSchema)
  .action(async ({ parsedInput }) => {
    const actor = await actorId();
    const invoice = await getInvoiceForActor(parsedInput.invoiceId, actor);
    if (!invoice.viewerIsAdmin) {
      throw new ActionError("Only the fleet admin can refresh TARS charges.", 403);
    }
    await saveTarsIds(parsedInput.invoiceId, parsedInput.contractDid, parsedInput.vehicleDid);
    const result = await syncRentalCharges(parsedInput.invoiceId);
    revalidatePath(`/dashboard/finance/invoices/${parsedInput.invoiceId}`);
    revalidatePath("/dashboard/finance");
    return result;
  });

const optionalNumber = z.number().nullable().optional();

const chargesUpdateSchema = z.object({
  invoiceId: z.string(),
  odometerOut: optionalNumber,
  odometerIn: optionalNumber,
  fuelOut: optionalNumber,
  fuelIn: optionalNumber,
  actualReturnAt: z.string().optional().nullable(),
  abuDhabiAed: z.coerce.number().min(0),
  drivingFinesAed: z.coerce.number().min(0),
  cleaningAed: z.coerce.number().min(0),
  damageAed: z.coerce.number().min(0),
  otherAed: z.coerce.number().min(0),
  otherDescription: z.string().max(120).optional(),
  damageDescription: z.string().max(120).optional(),
});

export const updateInvoiceChargesAction = actionClient
  .inputSchema(chargesUpdateSchema)
  .action(async ({ parsedInput }) => {
    try {
      await applyInvoiceCharges(await actorId(), parsedInput.invoiceId, parsedInput);
    } catch (error) {
      throw new ActionError(
        error instanceof Error ? error.message : "Could not update the invoice charges.",
        400
      );
    }
    revalidatePath(`/dashboard/finance/invoices/${parsedInput.invoiceId}`);
    revalidatePath("/dashboard/finance");
    revalidatePath("/dashboard/finance/invoices");
    return { ok: true };
  });
