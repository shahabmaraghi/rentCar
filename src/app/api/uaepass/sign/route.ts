import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ApiError } from "@/server/http";
import { issueInvoiceForBooking } from "@/server/finance";
import { buildRentalContractPdf } from "@/server/contract-pdf";
import {
  UAE_PASS_INELIGIBLE,
  appBase,
  createSignerProcess,
  getRentalForActor,
  saveContractFile,
} from "@/server/uaepass";
import { prisma } from "@/server/db";

export async function GET(request: Request) {
  const bookingId = new URL(request.url).searchParams.get("bookingId") ?? "";
  const base = appBase(request);
  const contractPage = `${base}/rentals/booking/${bookingId}/contract`;
  const session = await getServerSession(authOptions);
  if (!session?.user.id) {
    return NextResponse.redirect(`${base}/login?callbackUrl=${encodeURIComponent(`/rentals/booking/${bookingId}/contract`)}`);
  }

  try {
    const { booking, actor } = await getRentalForActor(bookingId, session.user.id);
    if (actor.uaePassUserType === "SOP1") {
      return NextResponse.redirect(`${contractPage}?notice=ineligible`);
    }
    if (booking.contract?.status === "signed") {
      return NextResponse.redirect(`${base}/rentals/booking/${bookingId}/pay`);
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
      renterName: `${booking.renter?.firstName || ""} ${booking.renter?.lastName || ""}`.trim() || booking.bookerName,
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
    await saveContractFile(booking.id, "unsigned", pdf);

    const process = await createSignerProcess(pdf, `${base}/api/uaepass/sign/callback`, request);
    await prisma.rentalContract.upsert({
      where: { bookingId: booking.id },
      update: {
        status: "signing",
        signerProcessId: process.id,
        documentUrl: process.documentUrl,
        signingToken: process.token,
        failureReason: null,
      },
      create: {
        id: crypto.randomUUID(),
        bookingId: booking.id,
        status: "signing",
        signerProcessId: process.id,
        documentUrl: process.documentUrl,
        signingToken: process.token,
      },
    });

    return NextResponse.redirect(process.pendingUrl);
  } catch (error) {
    const message = error instanceof ApiError ? error.message : "UAE PASS could not start the signature.";
    const code = message === UAE_PASS_INELIGIBLE ? "ineligible" : "failed";
    return NextResponse.redirect(`${contractPage}?notice=${code}`);
  }
}
