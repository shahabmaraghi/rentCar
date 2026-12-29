import { randomUUID } from "crypto";
import { prisma } from "@/server/db";
import { ApiError } from "@/server/http";
import {
  INSURANCE_PER_DAY_AED,
  INVOICE_LINE_ORDER,
  LINE_LABELS,
  OPENING_LINE_KINDS,
  TAXABLE_KINDS,
  VAT_RATE,
} from "@/lib/invoice-lines";

export { VAT_RATE, INSURANCE_PER_DAY_AED };

const invoiceInclude = {
  lines: { orderBy: { description: "asc" as const } },
  payments: { include: { refunds: true }, orderBy: { paidAt: "desc" as const } },
  deposit: true,
  renter: true,
  booking: { include: { vehicle: true, contract: true } },
};

export type InvoiceRecord = Awaited<ReturnType<typeof getInvoiceById>>;

type ChargeLine = {
  kind: string;
  description: string;
  quantity: number;
  unitAed: number;
  amountAed: number;
  taxable: boolean;
};

type VehicleRates = {
  modelName: string;
  dailyRateAed: number;
  depositAed: number;
  includedKmPerDay?: number;
  extraKmRateAed?: number;
  lateFeePerHourAed?: number;
  fuelUnitPriceAed?: number;
};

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

export function extraKilometers(
  odometerOut: number | null | undefined,
  odometerIn: number | null | undefined,
  includedKm: number
) {
  if (odometerOut == null || odometerIn == null) return 0;
  return Math.max(0, money(odometerIn - odometerOut - includedKm));
}

export function lateHours(scheduledEnd: Date, actualReturnAt: Date | null | undefined) {
  if (!actualReturnAt) return 0;
  const ms = actualReturnAt.getTime() - scheduledEnd.getTime();
  if (ms <= 0) return 0;
  return Math.ceil(ms / (60 * 60 * 1000));
}

export function fuelShortageUnits(
  fuelOut: number | null | undefined,
  fuelIn: number | null | undefined
) {
  if (fuelOut == null || fuelIn == null) return 0;
  return Math.max(0, money(fuelOut - fuelIn));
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

function zeroLine(kind: string, description: string, taxable: boolean): ChargeLine {
  return {
    kind,
    description,
    quantity: 1,
    unitAed: 0,
    amountAed: 0,
    taxable,
  };
}

function quoteFor(booking: {
  startTime: Date;
  endTime: Date;
  status: number;
  vehicle: VehicleRates;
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

  const openingLines: ChargeLine[] = [
    {
      kind: "rental",
      description: `${booking.vehicle.modelName} rental rate`,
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

  const extraLines: ChargeLine[] = [
    zeroLine("extra_km", "Extra kilometers", true),
    zeroLine("abu_dhabi", "Abu Dhabi tolls", false),
    zeroLine("driving_fines", "Driving fines", false),
    zeroLine("fuel_shortage", "Fuel shortage", false),
    zeroLine("late_return", "Late return", true),
    zeroLine("cleaning", "Cleaning", true),
    zeroLine("damage", "Accidents and vehicle damage", true),
    zeroLine("other", "Other expenses", true),
  ];

  return {
    days,
    rental,
    insurance,
    vat,
    deposit,
    subtotal,
    total,
    lines: openingLines,
    invoiceLines: [...openingLines, ...extraLines],
  };
}

export function previewQuote(
  vehicle: VehicleRates,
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

function newTransactionId() {
  return `TXN-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;
}

export async function ensureChargeLines(invoiceId: string) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { lines: true },
  });
  if (!invoice) return;

  const existing = new Set(invoice.lines.map((line) => line.kind));
  const missing = INVOICE_LINE_ORDER.filter((kind) => !existing.has(kind));
  if (missing.length === 0) return;

  await prisma.invoiceLine.createMany({
    data: missing.map((kind) => ({
      id: randomUUID(),
      invoiceId,
      kind,
      description: LINE_LABELS[kind] ?? kind,
      quantity: 1,
      unitAed: 0,
      amountAed: 0,
      taxable: TAXABLE_KINDS.has(kind),
    })),
  });
}

export async function recalculateInvoiceTotals(invoiceId: string) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { lines: true, deposit: true },
  });
  if (!invoice || invoice.status === "void") return;

  const taxable = money(
    invoice.lines
      .filter((line) => TAXABLE_KINDS.has(line.kind))
      .reduce((sum, line) => sum + line.amountAed, 0)
  );
  const vat = money(taxable * VAT_RATE);
  const vatLine = invoice.lines.find((line) => line.kind === "vat");
  if (vatLine) {
    await prisma.invoiceLine.update({
      where: { id: vatLine.id },
      data: { amountAed: vat, unitAed: vat, description: "VAT 5%" },
    });
  }

  const deposit = invoice.lines.find((line) => line.kind === "deposit")?.amountAed ?? invoice.depositAed;
  const subtotal = money(
    invoice.lines
      .filter((line) => line.kind !== "vat" && line.kind !== "deposit")
      .reduce((sum, line) => sum + line.amountAed, 0)
  );

  await prisma.invoice.update({
    where: { id: invoice.id },
    data: {
      subtotalAed: subtotal,
      vatAed: vat,
      depositAed: deposit,
      totalAed: money(subtotal + vat + deposit),
    },
  });
  await refreshInvoice(invoice.id);
}

export async function issueInvoiceForBooking(bookingId: string) {
  const existing = await prisma.invoice.findUnique({ where: { bookingId } });
  if (existing) {
    await ensureChargeLines(existing.id);
    return existing;
  }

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
  const depositTxn = newTransactionId();
  const settleTxn = newTransactionId();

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
        "This customer invoice lists the rental rate, extra kilometers, Salik, Abu Dhabi tolls, RTA charges, driving fines, fuel shortage, late return, cleaning, damage, other expenses, VAT, and the security deposit. Extra charges are posted when the vehicle is returned or when those services report them.",
      lines: {
        create: quote.invoiceLines.map((line) => ({ id: randomUUID(), ...line })),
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
                  transactionId: settleTxn,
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
                  transactionId: depositTxn,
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

  const invoices = await prisma.invoice.findMany({ select: { id: true } });
  for (const invoice of invoices) {
    await ensureChargeLines(invoice.id);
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

async function upsertLine(
  invoiceId: string,
  kind: string,
  data: { quantity: number; unitAed: number; amountAed: number; description: string }
) {
  const existing = await prisma.invoiceLine.findFirst({
    where: { invoiceId, kind },
  });
  if (existing) {
    await prisma.invoiceLine.update({
      where: { id: existing.id },
      data,
    });
    return;
  }
  await prisma.invoiceLine.create({
    data: {
      id: randomUUID(),
      invoiceId,
      kind,
      taxable: TAXABLE_KINDS.has(kind),
      ...data,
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

  await ensureChargeLines(invoiceId);

  const salik = money(input.salikAed);
  const rta = money(input.rtaAed);
  await upsertLine(invoiceId, "salik", {
    amountAed: salik,
    unitAed: input.salikQuantity > 0 ? money(salik / input.salikQuantity) : salik,
    quantity: input.salikQuantity,
    description: input.salikDescription,
  });
  await upsertLine(invoiceId, "rta", {
    amountAed: rta,
    unitAed: input.rtaQuantity > 0 ? money(rta / input.rtaQuantity) : rta,
    quantity: input.rtaQuantity,
    description: input.rtaDescription,
  });

  await prisma.invoice.update({
    where: { id: invoice.id },
    data: {
      notes:
        "Salik tolls come from the TARS contract and vehicle charge endpoints. RTA fines come from the vehicle one-month fines endpoint. The published Salik tariff is used when a crossing has no fare. Abu Dhabi tolls, extra kilometers, fuel, late return, cleaning, damage, driving fines, and other expenses are posted on this invoice by the rental desk.",
    },
  });
  await recalculateInvoiceTotals(invoice.id);
}

export type InvoiceChargeInput = {
  odometerOut?: number | null;
  odometerIn?: number | null;
  fuelOut?: number | null;
  fuelIn?: number | null;
  actualReturnAt?: string | null;
  abuDhabiAed: number;
  drivingFinesAed: number;
  cleaningAed: number;
  damageAed: number;
  otherAed: number;
  otherDescription?: string;
  damageDescription?: string;
};

export async function applyInvoiceCharges(actorId: string, invoiceId: string, input: InvoiceChargeInput) {
  if (!(await userIsAdmin(actorId))) throw new ApiError("Forbidden", 403);

  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { booking: { include: { vehicle: true } } },
  });
  if (!invoice) throw new ApiError("Invoice not found", 404);
  if (invoice.status === "void") throw new ApiError("This invoice is void.", 400);

  await ensureChargeLines(invoiceId);

  const actualReturnAt = input.actualReturnAt ? new Date(input.actualReturnAt) : null;
  if (actualReturnAt && Number.isNaN(actualReturnAt.getTime())) {
    throw new ApiError("Enter a valid return time.", 400);
  }

  const odometerOut = input.odometerOut ?? null;
  const odometerIn = input.odometerIn ?? null;
  const fuelOut = input.fuelOut ?? null;
  const fuelIn = input.fuelIn ?? null;

  if (odometerOut != null && odometerIn != null && odometerIn < odometerOut) {
    throw new ApiError("Return odometer cannot be lower than the pickup reading.", 400);
  }
  if (fuelOut != null && (fuelOut < 0 || fuelOut > 8)) {
    throw new ApiError("Fuel at pickup must be between 0 and 8 eighths.", 400);
  }
  if (fuelIn != null && (fuelIn < 0 || fuelIn > 8)) {
    throw new ApiError("Fuel at return must be between 0 and 8 eighths.", 400);
  }

  await prisma.booking.update({
    where: { id: invoice.bookingId },
    data: {
      odometerOut,
      odometerIn,
      fuelOut,
      fuelIn,
      actualReturnAt,
    },
  });

  const vehicle = invoice.booking.vehicle;
  const days = rentalDays(invoice.booking.startTime, invoice.booking.endTime);
  const includedKm = money(days * (vehicle.includedKmPerDay ?? 250));
  const extraKm = extraKilometers(odometerOut, odometerIn, includedKm);
  const extraKmRate = vehicle.extraKmRateAed ?? 2;
  const extraKmAmount = money(extraKm * extraKmRate);

  const hoursLate = lateHours(invoice.booking.endTime, actualReturnAt);
  const lateRate = vehicle.lateFeePerHourAed ?? 50;
  const lateAmount = money(hoursLate * lateRate);

  const fuelUnits = fuelShortageUnits(fuelOut, fuelIn);
  const fuelRate = vehicle.fuelUnitPriceAed ?? 20;
  const fuelAmount = money(fuelUnits * fuelRate);

  await upsertLine(invoiceId, "extra_km", {
    quantity: extraKm || 1,
    unitAed: extraKmRate,
    amountAed: extraKmAmount,
    description:
      extraKm > 0
        ? `Extra kilometers (${extraKm} km over ${includedKm} km included)`
        : "Extra kilometers",
  });
  await upsertLine(invoiceId, "late_return", {
    quantity: hoursLate || 1,
    unitAed: lateRate,
    amountAed: lateAmount,
    description: hoursLate > 0 ? `Late return (${hoursLate} hour${hoursLate === 1 ? "" : "s"})` : "Late return",
  });
  await upsertLine(invoiceId, "fuel_shortage", {
    quantity: fuelUnits || 1,
    unitAed: fuelRate,
    amountAed: fuelAmount,
    description:
      fuelUnits > 0 ? `Fuel shortage (${fuelUnits} eighth${fuelUnits === 1 ? "" : "s"})` : "Fuel shortage",
  });

  const abuDhabi = money(Math.max(0, input.abuDhabiAed));
  const drivingFines = money(Math.max(0, input.drivingFinesAed));
  const cleaning = money(Math.max(0, input.cleaningAed));
  const damage = money(Math.max(0, input.damageAed));
  const other = money(Math.max(0, input.otherAed));

  await upsertLine(invoiceId, "abu_dhabi", {
    quantity: 1,
    unitAed: abuDhabi,
    amountAed: abuDhabi,
    description: "Abu Dhabi tolls",
  });
  await upsertLine(invoiceId, "driving_fines", {
    quantity: 1,
    unitAed: drivingFines,
    amountAed: drivingFines,
    description: "Driving fines",
  });
  await upsertLine(invoiceId, "cleaning", {
    quantity: 1,
    unitAed: cleaning,
    amountAed: cleaning,
    description: "Cleaning",
  });
  await upsertLine(invoiceId, "damage", {
    quantity: 1,
    unitAed: damage,
    amountAed: damage,
    description: input.damageDescription?.trim() || "Accidents and vehicle damage",
  });
  await upsertLine(invoiceId, "other", {
    quantity: 1,
    unitAed: other,
    amountAed: other,
    description: input.otherDescription?.trim() || "Other expenses",
  });

  await recalculateInvoiceTotals(invoiceId);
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
  await assertInvoiceAccess(invoiceId, actorId);
  await ensureChargeLines(invoiceId);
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

  const lineTotals = INVOICE_LINE_ORDER.map((kind) => ({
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
  input: { invoiceId: string; amountAed: number; method: string; reference?: string; transactionId?: string }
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

  const transactionId = input.transactionId?.trim() || input.reference?.trim() || newTransactionId();

  await prisma.rentalPayment.create({
    data: {
      id: randomUUID(),
      invoiceId: invoice.id,
      amountAed: amount,
      method: input.method,
      status: "completed",
      provider: "manual",
      reference: input.reference?.trim() || transactionId,
      transactionId,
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

  const transactionId = newTransactionId();
  await prisma.rentalPayment.create({
    data: {
      id: randomUUID(),
      invoiceId: invoice.id,
      amountAed: balance,
      method: "card",
      status: "completed",
      provider: "manual",
      reference: transactionId,
      transactionId,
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

export { OPENING_LINE_KINDS };
