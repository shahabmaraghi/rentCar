import { randomUUID } from "crypto";
import { prisma } from "@/server/db";
import { ApiError } from "@/server/http";

export const VAT_RATE = 0.05;
export const INSURANCE_PER_DAY_AED = 20;

const invoiceInclude = {
  lines: { orderBy: { description: "asc" as const } },
  payments: { include: { refunds: true }, orderBy: { paidAt: "desc" as const } },
  deposit: true,
  renter: true,
  booking: { include: { vehicle: true, contract: true } },
};

export type InvoiceRecord = Awaited<ReturnType<typeof getInvoiceById>>;

export function money(value: number) {
  return Math.round(value * 100) / 100;
}

export function formatAed(value: number) {
  return new Intl.NumberFormat("en-AE", {
    style: "currency",
    currency: "AED",
  }).format(money(value));
}

export function rentalDays(start: Date, end: Date) {
  const ms = end.getTime() - start.getTime();
  return Math.max(1, Math.ceil(ms / (24 * 60 * 60 * 1000)));
}

function netPaid(payments: { amountAed: number; status: string; refunds: { amountAed: number; status: string }[] }[]) {
  return money(
    payments.reduce((sum, payment) => {
      if (payment.status !== "completed") return sum;
      const refunded = payment.refunds
        .filter((refund) => refund.status === "completed")
        .reduce((total, refund) => total + refund.amountAed, 0);
      return sum + payment.amountAed - refunded;
    }, 0)
  );
}

async function userIsAdmin(userId: string) {
  const link = await prisma.userRole.findFirst({
    where: { userId, role: { name: "Admin" } },
  });
  return Boolean(link);
}

function quoteFor(booking: {
  startTime: Date;
  endTime: Date;
  status: number;
  vehicle: { modelName: string; dailyRateAed: number; depositAed: number };
}) {
  const days = rentalDays(booking.startTime, booking.endTime);
  const rental = money(days * booking.vehicle.dailyRateAed);
  const insurance = money(days * INSURANCE_PER_DAY_AED);
  const salik = 0;
  const rta = 0;
  const taxable = money(rental + insurance);
  const vat = money(taxable * VAT_RATE);
  const deposit = money(booking.vehicle.depositAed);
  const subtotal = money(rental + insurance + salik + rta);
  const total = money(subtotal + vat + deposit);

  const lines = [
    {
      kind: "rental",
      description: `${booking.vehicle.modelName} rental`,
      quantity: days,
      unitAed: booking.vehicle.dailyRateAed,
      amountAed: rental,
      taxable: true,
    },
    {
      kind: "insurance",
      description: "Rental insurance",
      quantity: days,
      unitAed: INSURANCE_PER_DAY_AED,
      amountAed: insurance,
      taxable: true,
    },
    {
      kind: "salik",
      description: "Salik tolls",
      quantity: 1,
      unitAed: salik,
      amountAed: salik,
      taxable: false,
    },
    {
      kind: "rta",
      description: "RTA charges",
      quantity: 1,
      unitAed: rta,
      amountAed: rta,
      taxable: false,
    },
    {
      kind: "vat",
      description: "VAT 5%",
      quantity: 1,
      unitAed: vat,
      amountAed: vat,
      taxable: false,
    },
    {
      kind: "deposit",
      description: "Refundable security deposit",
      quantity: 1,
      unitAed: deposit,
      amountAed: deposit,
      taxable: false,
    },
  ];

  return { days, rental, insurance, vat, deposit, subtotal, total, lines };
}

export function previewQuote(
  vehicle: { modelName: string; dailyRateAed: number; depositAed: number },
  start: Date,
  end: Date
) {
  return quoteFor({
    startTime: start,
    endTime: end,
    status: 0,
    vehicle,
  });
}

function openingSettlement(status: number, total: number, deposit: number) {
  if (status === 2) {
    return { status: "void", paid: 0, depositStatus: "pending" as const, payDeposit: false, payFull: false };
  }
  if (status === 3) {
    return { status: "paid", paid: total, depositStatus: "released" as const, payDeposit: false, payFull: true };
  }
  if (status === 1) {
    return {
      status: deposit > 0 && deposit < total ? "partial" : "paid",
      paid: deposit,
      depositStatus: deposit > 0 ? ("held" as const) : ("pending" as const),
      payDeposit: deposit > 0,
      payFull: false,
    };
  }
  return { status: "issued", paid: 0, depositStatus: "pending" as const, payDeposit: false, payFull: false };
}

export async function issueInvoiceForBooking(bookingId: string) {
  const existing = await prisma.invoice.findUnique({ where: { bookingId } });
  if (existing) return existing;

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { vehicle: true },
  });

  if (!booking) throw new ApiError("Booking not found", 404);

  const quote = quoteFor(booking);
  const settlement = openingSettlement(booking.status, quote.total, quote.deposit);
  const count = await prisma.invoice.count();
  const number = `INV-${booking.createdAt.getFullYear()}-${String(count + 1).padStart(4, "0")}`;
  const now = new Date();

  const invoice = await prisma.invoice.create({
    data: {
      id: randomUUID(),
      number,
      bookingId: booking.id,
      renterId: booking.renterId,
      status: settlement.status,
      issuedAt: booking.createdAt,
      dueAt: booking.startTime,
      subtotalAed: quote.subtotal,
      vatAed: quote.vat,
      depositAed: quote.deposit,
      totalAed: quote.total,
      paidAed: settlement.paid,
      notes:
        "Salik tolls and RTA charges are posted on this invoice when those services report them. Payment opens after the renter signs the rental contract with UAE PASS.",
      lines: {
        create: quote.lines.map((line) => ({ id: randomUUID(), ...line })),
      },
      deposit: {
        create: {
          id: randomUUID(),
          amountAed: quote.deposit,
          status: settlement.depositStatus,
          heldAt: settlement.depositStatus === "held" || settlement.depositStatus === "released" ? now : null,
          releasedAt: settlement.depositStatus === "released" ? now : null,
        },
      },
      payments: {
        create: [
          ...(settlement.payFull
            ? [
                {
                  id: randomUUID(),
                  amountAed: quote.total,
                  method: "card",
                  status: "completed",
                  provider: "manual",
                  reference: `SETTLE-${number}`,
                  note: "Settlement for a completed rental.",
                  paidAt: booking.endTime,
                },
              ]
            : []),
          ...(settlement.payDeposit
            ? [
                {
                  id: randomUUID(),
                  amountAed: quote.deposit,
                  method: "card",
                  status: "completed",
                  provider: "manual",
                  reference: `DEP-${number}`,
                  note: "Security deposit collected at confirmation.",
                  paidAt: booking.createdAt,
                },
              ]
            : []),
        ],
      },
    },
  });

  await prisma.rentalContract.create({
    data: {
      id: randomUUID(),
      bookingId: booking.id,
      status: "draft",
    },
  });

  return invoice;
}

async function assertContractReadyForPayment(bookingId: string, required: boolean) {
  const contract = await prisma.rentalContract.findUnique({ where: { bookingId } });
  if (!contract && !required) return;
  if (contract?.status === "signed") return;
  throw new ApiError("The renter must sign the rental contract with UAE PASS before payment.", 400);
}

export async function ensureInvoices() {
  const missing = await prisma.booking.findMany({
    where: { invoice: null },
    select: { id: true },
  });

  for (const booking of missing) {
    await issueInvoiceForBooking(booking.id);
  }
}

async function refreshInvoice(invoiceId: string) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { payments: { include: { refunds: true } }, deposit: true },
  });

  if (!invoice || invoice.status === "void") return;

  const paid = netPaid(invoice.payments);
  let status = "issued";
  if (paid <= 0) status = "issued";
  else if (paid + 0.009 >= invoice.totalAed) status = "paid";
  else status = "partial";

  let depositStatus = invoice.deposit?.status ?? "pending";
  if (invoice.deposit && depositStatus !== "released" && depositStatus !== "captured") {
    depositStatus = paid + 0.009 >= invoice.deposit.amountAed ? "held" : "pending";
  }

  await prisma.invoice.update({
    where: { id: invoiceId },
    data: {
      paidAed: paid,
      status,
      deposit: invoice.deposit
        ? {
            update: {
              status: depositStatus,
              heldAt:
                depositStatus === "held" || depositStatus === "captured" || depositStatus === "released"
                  ? invoice.deposit.heldAt ?? new Date()
                  : null,
            },
          }
        : undefined,
    },
  });
}

export async function postExternalCharges(
  invoiceId: string,
  input: {
    salikAed: number;
    rtaAed: number;
    salikQuantity: number;
    rtaQuantity: number;
    salikDescription: string;
    rtaDescription: string;
  }
) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { lines: true },
  });
  if (!invoice || invoice.status === "void") return;

  const salik = money(input.salikAed);
  const rta = money(input.rtaAed);
  const updates = [
    { kind: "salik", amount: salik, quantity: input.salikQuantity, description: input.salikDescription },
    { kind: "rta", amount: rta, quantity: input.rtaQuantity, description: input.rtaDescription },
  ];

  for (const line of updates) {
    const existing = invoice.lines.find((item) => item.kind === line.kind);
    if (!existing) continue;
    await prisma.invoiceLine.update({
      where: { id: existing.id },
      data: {
        amountAed: line.amount,
        unitAed: line.quantity > 0 ? money(line.amount / line.quantity) : line.amount,
        quantity: line.quantity,
        description: line.description,
      },
    });
  }

  const rental = invoice.lines.find((line) => line.kind === "rental")?.amountAed ?? 0;
  const insurance = invoice.lines.find((line) => line.kind === "insurance")?.amountAed ?? 0;
  const deposit = invoice.lines.find((line) => line.kind === "deposit")?.amountAed ?? invoice.depositAed;
  const vat = money((rental + insurance) * VAT_RATE);
  const vatLine = invoice.lines.find((line) => line.kind === "vat");
  if (vatLine) {
    await prisma.invoiceLine.update({
      where: { id: vatLine.id },
      data: { amountAed: vat, unitAed: vat },
    });
  }

  const subtotal = money(rental + insurance + salik + rta);
  await prisma.invoice.update({
    where: { id: invoice.id },
    data: {
      subtotalAed: subtotal,
      vatAed: vat,
      totalAed: money(subtotal + vat + deposit),
      notes:
        "Salik tolls come from the TARS contract and vehicle charge endpoints. RTA fines come from the vehicle one-month fines endpoint. The published Salik tariff is used when a crossing has no fare.",
    },
  });
  await refreshInvoice(invoice.id);
}

export async function voidUnpaidInvoice(bookingId: string) {
  const invoice = await prisma.invoice.findUnique({ where: { bookingId } });
  if (!invoice || invoice.paidAed > 0 || invoice.status === "void") return;

  await prisma.invoice.update({
    where: { id: invoice.id },
    data: { status: "void" },
  });
}

async function assertInvoiceAccess(invoiceId: string, actorId: string) {
  const [invoice, admin] = await Promise.all([
    prisma.invoice.findUnique({ where: { id: invoiceId }, include: invoiceInclude }),
    userIsAdmin(actorId),
  ]);

  if (!invoice) throw new ApiError("Invoice not found", 404);
  if (!admin && invoice.renterId !== actorId) throw new ApiError("Forbidden", 403);

  return { invoice, admin };
}

export async function getInvoiceForActor(invoiceId: string, actorId: string) {
  const { invoice, admin } = await assertInvoiceAccess(invoiceId, actorId);
  return { ...invoice, balanceAed: money(invoice.totalAed - invoice.paidAed), viewerIsAdmin: admin };
}

export async function getInvoiceById(invoiceId: string) {
  return prisma.invoice.findUnique({ where: { id: invoiceId }, include: invoiceInclude });
}

export async function listInvoices(actorId: string) {
  await ensureInvoices();
  const admin = await userIsAdmin(actorId);

  const invoices = await prisma.invoice.findMany({
    where: admin ? {} : { renterId: actorId },
    include: {
      booking: { include: { vehicle: true } },
      renter: true,
      deposit: true,
    },
    orderBy: { issuedAt: "desc" },
  });

  return invoices.map((invoice) => ({
    ...invoice,
    balanceAed: money(Math.max(0, invoice.totalAed - invoice.paidAed)),
  }));
}

export async function listPayments(actorId: string) {
  await ensureInvoices();
  const admin = await userIsAdmin(actorId);

  return prisma.rentalPayment.findMany({
    where: admin ? {} : { invoice: { renterId: actorId } },
    include: {
      refunds: true,
      invoice: { include: { booking: { include: { vehicle: true } }, renter: true } },
    },
    orderBy: { paidAt: "desc" },
  });
}

export async function financeSummary(actorId: string) {
  await ensureInvoices();
  const admin = await userIsAdmin(actorId);
  const invoices = await prisma.invoice.findMany({
    where: admin ? {} : { renterId: actorId },
    include: {
      lines: true,
      payments: { include: { refunds: true } },
      deposit: true,
    },
  });

  const active = invoices.filter((invoice) => invoice.status !== "void");
  const collected = money(
    active.reduce((sum, invoice) => sum + netPaid(invoice.payments), 0)
  );
  const invoiced = money(active.reduce((sum, invoice) => sum + invoice.totalAed, 0));
  const outstanding = money(
    active.reduce((sum, invoice) => sum + Math.max(0, invoice.totalAed - netPaid(invoice.payments)), 0)
  );
  const vat = money(active.reduce((sum, invoice) => sum + invoice.vatAed, 0));
  const depositsHeld = money(
    active
      .filter((invoice) => invoice.deposit?.status === "held")
      .reduce((sum, invoice) => sum + (invoice.deposit?.amountAed ?? 0), 0)
  );

  const lineTotals = ["rental", "insurance", "salik", "rta", "vat", "deposit"].map((kind) => ({
    kind,
    amountAed: money(
      active.reduce(
        (sum, invoice) =>
          sum +
          invoice.lines
            .filter((line) => line.kind === kind)
            .reduce((lineSum, line) => lineSum + line.amountAed, 0),
        0
      )
    ),
  }));

  const byStatus = ["issued", "partial", "paid", "void"].map((status) => ({
    name: statusLabel(status),
    value: invoices.filter((invoice) => invoice.status === status).length,
  }));

  return {
    admin,
    invoiced,
    collected,
    outstanding,
    vat,
    depositsHeld,
    invoiceCount: invoices.length,
    openCount: active.filter((invoice) => invoice.status === "issued" || invoice.status === "partial").length,
    lineTotals,
    byStatus,
  };
}

export function statusLabel(status: string) {
  const labels: Record<string, string> = {
    issued: "Issued",
    partial: "Partially paid",
    paid: "Paid",
    void: "Void",
    pending: "Pending",
    held: "Held",
    released: "Released",
    captured: "Captured",
    completed: "Completed",
    refunded: "Refunded",
    cash: "Cash",
    card: "Card",
    bank_transfer: "Bank transfer",
    draft: "Draft",
    signing: "Awaiting signature",
    signed: "Signed",
    failed: "Failed",
    canceled: "Cancelled",
  };
  return labels[status] ?? status;
}

export async function recordPayment(
  actorId: string,
  input: { invoiceId: string; amountAed: number; method: string; reference?: string }
) {
  if (!(await userIsAdmin(actorId))) throw new ApiError("Forbidden", 403);

  const invoice = await prisma.invoice.findUnique({ where: { id: input.invoiceId } });
  if (!invoice) throw new ApiError("Invoice not found", 404);
  if (invoice.status === "void") throw new ApiError("This invoice is void.", 400);
  await assertContractReadyForPayment(invoice.bookingId, false);

  const amount = money(input.amountAed);
  const balance = money(invoice.totalAed - invoice.paidAed);
  if (amount <= 0 || amount > balance + 0.009) {
    throw new ApiError("Enter an amount up to the balance due.", 400);
  }

  await prisma.rentalPayment.create({
    data: {
      id: randomUUID(),
      invoiceId: invoice.id,
      amountAed: amount,
      method: input.method,
      status: "completed",
      provider: "manual",
      reference: input.reference?.trim() || `PAY-${Date.now()}`,
      note: "Recorded by the rental desk.",
    },
  });

  await refreshInvoice(invoice.id);
}

export async function payOwnInvoice(actorId: string, invoiceId: string) {
  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  if (!invoice || invoice.renterId !== actorId) throw new ApiError("Forbidden", 403);
  if (invoice.status === "void") throw new ApiError("This invoice is void.", 400);

  await assertContractReadyForPayment(invoice.bookingId, true);

  const balance = money(invoice.totalAed - invoice.paidAed);
  if (balance <= 0) return;

  await prisma.rentalPayment.create({
    data: {
      id: randomUUID(),
      invoiceId: invoice.id,
      amountAed: balance,
      method: "card",
      status: "completed",
      provider: "manual",
      reference: `PAY-${Date.now()}`,
      note: "Paid after the UAE PASS contract signature.",
    },
  });

  await refreshInvoice(invoice.id);
}

export async function updateDeposit(
  actorId: string,
  invoiceId: string,
  action: "release" | "capture"
) {
  if (!(await userIsAdmin(actorId))) throw new ApiError("Forbidden", 403);

  const deposit = await prisma.securityDeposit.findUnique({ where: { invoiceId } });
  if (!deposit) throw new ApiError("Deposit not found", 404);
  if (deposit.status !== "held") {
    throw new ApiError("Only a held deposit can be released or captured.", 400);
  }

  await prisma.securityDeposit.update({
    where: { id: deposit.id },
    data: {
      status: action === "release" ? "released" : "captured",
      releasedAt: new Date(),
    },
  });
}

export async function refundPayment(
  actorId: string,
  input: { paymentId: string; amountAed: number; reason: string }
) {
  if (!(await userIsAdmin(actorId))) throw new ApiError("Forbidden", 403);

  const payment = await prisma.rentalPayment.findUnique({
    where: { id: input.paymentId },
    include: { refunds: true },
  });
  if (!payment || payment.status !== "completed") {
    throw new ApiError("Payment not found", 404);
  }

  const already = payment.refunds
    .filter((refund) => refund.status === "completed")
    .reduce((sum, refund) => sum + refund.amountAed, 0);
  const amount = money(input.amountAed);
  if (amount <= 0 || amount > money(payment.amountAed - already) + 0.009) {
    throw new ApiError("Enter an amount up to the remaining payment.", 400);
  }

  await prisma.refund.create({
    data: {
      id: randomUUID(),
      paymentId: payment.id,
      amountAed: amount,
      reason: input.reason.trim(),
      status: "completed",
    },
  });

  await refreshInvoice(payment.invoiceId);
}
