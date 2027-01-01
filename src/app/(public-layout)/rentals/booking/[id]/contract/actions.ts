"use server";

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/server/db";
import { issueInvoiceForBooking } from "@/server/finance";
import { buildRentalContractPdf } from "@/server/contract-pdf";
import { ApiError } from "@/server/http";
import { saveSignedContract } from "@/server/contract-files";
import { getRentalForActor, isUaePassStaging } from "@/server/uaepass";

export async function signDemoContractAction(formData: FormData) {
  const bookingId = String(formData.get("bookingId") || "");
  const session = await getServerSession(authOptions);
  if (!session?.user.id) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/rentals/booking/${bookingId}/contract`)}`);
  }

  if (!isUaePassStaging()) {
    redirect(`/rentals/booking/${bookingId}/contract?notice=failed`);
  }

  let missing = false;
  let failed = false;

  try {
    const { booking, actor } = await getRentalForActor(bookingId, session.user.id);
    if (booking.renterId !== actor.id) {
      throw new ApiError("Only the renter can sign this contract.", 403);
    }
    if (booking.contract?.status !== "signed") {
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
      await saveSignedContract(booking.id, pdf);

      await prisma.rentalContract.upsert({
        where: { bookingId: booking.id },
        update: {
          status: "signed",
          signedAt: new Date(),
          signingToken: null,
          failureReason: null,
        },
        create: {
          id: crypto.randomUUID(),
          bookingId: booking.id,
          status: "signed",
          signedAt: new Date(),
        },
      });
    }
  } catch (error) {
    missing = error instanceof ApiError && error.status === 404;
    failed = !missing;
    if (failed) console.error("Could not sign a rental contract", bookingId, error);
  }

  if (missing) redirect("/dashboard/bookings");
  if (failed) redirect(`/rentals/booking/${bookingId}/contract?notice=failed`);
  redirect(`/rentals/booking/${bookingId}/pay`);
}
