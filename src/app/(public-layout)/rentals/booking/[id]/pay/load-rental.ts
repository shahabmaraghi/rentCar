import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ApiError } from "@/server/http";
import { getRentalForActor } from "@/server/uaepass";

/** Loads a booking for its renter or an admin, and sends everyone else away. */
export async function loadRentalForPayment(bookingId: string, returnPath: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user.id) redirect(`/login?callbackUrl=${encodeURIComponent(returnPath)}`);

  let rental: Awaited<ReturnType<typeof getRentalForActor>>;
  try {
    rental = await getRentalForActor(bookingId, session.user.id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    redirect("/dashboard/bookings");
  }

  return { booking: rental.booking, isRenter: rental.booking.renterId === session.user.id };
}
