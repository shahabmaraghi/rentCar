import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils";
import { ApiError } from "@/server/http";
import { issuePickupPass } from "@/server/pickup";
import BookingQr from "./booking-qr";

const BookingQrPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const { id: bookingId } = await params;
  const session = await getServerSession(authOptions);

  if (!session?.user.id) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/rentals/booking/${bookingId}`)}`);
  }

  let result: Awaited<ReturnType<typeof issuePickupPass>>;
  try {
    result = await issuePickupPass(bookingId, session.user.id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    redirect("/dashboard/bookings");
  }

  const { booking, pass, reason } = result;

  if (reason === "The rental contract must be signed before pickup.") {
    redirect(`/rentals/booking/${bookingId}/contract`);
  }
  if (reason === "The invoice must be paid before pickup.") {
    redirect(`/rentals/booking/${bookingId}/pay`);
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 md:px-6 md:py-10">
      <div className="mb-6 md:mb-8">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Pickup QR
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Show this one-time code at pickup. Staff scan it to confirm the signed
          and paid rental, then hand over {booking.vehicle.modelName}.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          {formatDateTime(booking.startTime)} – {formatDateTime(booking.endTime)} ·{" "}
          {booking.vehicle.plateNumber}
        </p>
      </div>
      {pass?.ready ? (
        <div className="flex items-center justify-center">
          <BookingQr pickupUrl={pass.pickupUrl} bookingId={bookingId} />
        </div>
      ) : (
        <div className="mx-auto max-w-lg rounded-xl border p-6 text-center">
          <p className="font-medium">
            {pass?.used || booking.status === 1
              ? "This rental was already picked up."
              : reason || "This pickup code is not available."}
          </p>
          <Button asChild className="mt-4" variant="outline">
            <Link href="/dashboard/bookings">Back to bookings</Link>
          </Button>
        </div>
      )}
    </main>
  );
};

export default BookingQrPage;
