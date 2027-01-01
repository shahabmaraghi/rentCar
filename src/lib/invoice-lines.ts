export const VAT_RATE = 0.05;
export const INSURANCE_PER_DAY_AED = 20;

export const INVOICE_LINE_ORDER = [
  "rental",
  "insurance",
  "extra_km",
  "salik",
  "abu_dhabi",
  "rta",
  "driving_fines",
  "fuel_shortage",
  "late_return",
  "cleaning",
  "damage",
  "other",
  "vat",
  "deposit",
] as const;

export type InvoiceLineKind = (typeof INVOICE_LINE_ORDER)[number];

export const TAXABLE_KINDS = new Set<string>([
  "rental",
  "insurance",
  "extra_km",
  "late_return",
  "cleaning",
  "damage",
  "other",
]);

export const LINE_LABELS: Record<string, string> = {
  rental: "Rental rate",
  insurance: "Insurance",
  extra_km: "Extra kilometers",
  salik: "Salik tolls",
  abu_dhabi: "Abu Dhabi tolls",
  rta: "RTA charges",
  driving_fines: "Driving fines",
  fuel_shortage: "Fuel shortage",
  late_return: "Late return",
  cleaning: "Cleaning",
  damage: "Accidents and vehicle damage",
  other: "Other expenses",
  vat: "VAT",
  deposit: "Security deposit",
};

export const OPENING_LINE_KINDS = [
  "rental",
  "insurance",
  "salik",
  "rta",
  "vat",
  "deposit",
] as const;

export function lineSortIndex(kind: string) {
  const index = INVOICE_LINE_ORDER.indexOf(kind as InvoiceLineKind);
  return index === -1 ? INVOICE_LINE_ORDER.length : index;
}

export function paymentTransactionId(payment: {
  transactionId?: string | null;
  reference?: string | null;
}) {
  return payment.transactionId?.trim() || payment.reference?.trim() || "—";
}
