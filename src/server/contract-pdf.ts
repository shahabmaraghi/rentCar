import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { formatAed, rentalDays } from "@/server/finance";
import { formatDateTime } from "@/lib/utils";

type ContractPdfInput = {
  bookingId: string;
  renterName: string;
  email: string;
  phone: string;
  vehicle: string;
  plate: string;
  color: string;
  start: Date;
  end: Date;
  dailyRateAed: number;
  includedKmPerDay?: number;
  extraKmRateAed?: number;
  lateFeePerHourAed?: number;
  subtotalAed: number;
  vatAed: number;
  depositAed: number;
  totalAed: number;
};

export async function buildRentalContractPdf(input: ContractPdfInput) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const days = rentalDays(input.start, input.end);

  const lines = [
    ["Renter", input.renterName],
    ["Email", input.email],
    ["Phone", input.phone],
    ["Vehicle", `${input.vehicle} · ${input.color} · ${input.plate}`],
    ["Pickup", formatDateTime(input.start)],
    ["Return", formatDateTime(input.end)],
    ["Duration", `${days} day${days === 1 ? "" : "s"}`],
    ["Daily rate", formatAed(input.dailyRateAed)],
    ["Included kilometers", `${input.includedKmPerDay ?? 250} km / day`],
    ["Extra kilometer", formatAed(input.extraKmRateAed ?? 2)],
    ["Late return", `${formatAed(input.lateFeePerHourAed ?? 50)} / hour`],
    ["Rental and charges", formatAed(input.subtotalAed)],
    ["VAT", formatAed(input.vatAed)],
    ["Security deposit", formatAed(input.depositAed)],
    ["Total due", formatAed(input.totalAed)],
  ];

  page.drawText("Renta rental agreement", { x: 48, y: 790, size: 20, font: bold, color: rgb(0.1, 0.1, 0.1) });
  page.drawText(`Booking ${input.bookingId}`, { x: 48, y: 766, size: 10, font, color: rgb(0.35, 0.35, 0.35) });

  let y = 730;
  for (const [label, value] of lines) {
    page.drawText(label, { x: 48, y, size: 11, font: bold });
    page.drawText(value, { x: 180, y, size: 11, font });
    y -= 24;
  }

  const terms = [
    "By signing with UAE PASS, the renter agrees to hire the vehicle for the period above,",
    "to pay the total due, and to return the vehicle in the same condition.",
    "The security deposit is held until the vehicle is returned and any charges are settled.",
    "The customer invoice can include extra kilometers, Salik, Abu Dhabi tolls, RTA charges,",
    "driving fines, fuel shortage, late return, cleaning, damage, and other expenses.",
  ];
  y -= 8;
  for (const line of terms) {
    page.drawText(line, { x: 48, y, size: 10, font, color: rgb(0.2, 0.2, 0.2) });
    y -= 16;
  }

  page.drawRectangle({
    x: 100,
    y: 110,
    width: 400,
    height: 150,
    borderWidth: 1,
    borderColor: rgb(0.15, 0.15, 0.15),
  });
  page.drawText("Sign with UAE PASS", { x: 112, y: 236, size: 11, font: bold });

  return doc.save();
}
