import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/server/db";
import { issueInvoiceForBooking } from "@/server/finance";
import { buildRentalContractPdf } from "@/server/contract-pdf";
import { ApiError } from "@/server/http";
import { readSignedContract } from "@/server/contract-files";
import { getRentalForActor } from "@/server/uaepass";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function pdfResponse(bytes: Uint8Array, kind: "unsigned" | "signed") {
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="rental-contract-${kind}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookingId: string }> }
) {
  const session = await getServerSession(authOptions);
  const { bookingId } = await context.params;
  if (!session?.user.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const { booking } = await getRentalForActor(bookingId, session.user.id);
    if (booking.contract?.status === "signed") {
      return pdfResponse(await readSignedContract(bookingId), "signed");
    }

    let invoice = booking.invoice;
    if (!invoice) {
      await issueInvoiceForBooking(booking.id);
      invoice = await prisma.invoice.findUnique({
        where: { bookingId: booking.id },
        include: { lines: true, deposit: true },
      });
    }
    if (!invoice) throw new ApiError("Invoice not found", 404);

    const pdf = await buildRentalContractPdf({
      bookingId: booking.id,
      renterName:
        `${booking.renter?.firstName || ""} ${booking.renter?.lastName || ""}`.trim() ||
        booking.bookerName,
      email: booking.bookerEmail,
      phone: booking.bookerPhone,
      vehicle: booking.vehicle.modelName,
      plate: booking.vehicle.plateNumber,
      color: booking.vehicle.color,
      start: booking.startTime,
      end: booking.endTime,
      dailyRateAed: booking.vehicle.dailyRateAed,
      includedKmPerDay: booking.vehicle.includedKmPerDay,
      extraKmRateAed: booking.vehicle.extraKmRateAed,
      lateFeePerHourAed: booking.vehicle.lateFeePerHourAed,
      subtotalAed: invoice.subtotalAed,
      vatAed: invoice.vatAed,
      depositAed: invoice.depositAed,
      totalAed: invoice.totalAed,
    });
    return pdfResponse(pdf, "unsigned");
  } catch (error) {
    if (!(error instanceof ApiError)) console.error("Could not open a rental contract", bookingId, error);
    const status = error instanceof ApiError ? error.status : 500;
    return NextResponse.json({ message: "Contract not available." }, { status });
  }
}
