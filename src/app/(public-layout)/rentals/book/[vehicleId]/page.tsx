import React from "react";
import { BookingForm } from "./booking-form";
import { getVehicleById } from "@/data-access/vehicle";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";

const BookingPage = async ({
  params,
}: {
  params: Promise<{ vehicleId: string }>;
}) => {
  const { vehicleId } = await params;
  const session = await getServerSession(authOptions);

  if (!session?.user.id) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/rentals/book/${vehicleId}`)}`);
  }

  const vehicleToBook = await getVehicleById(vehicleId);

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 md:px-6 md:py-10">
      <div className="mb-6 md:mb-8">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Book a Vehicle
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You are booking as {session.user.firstName} {session.user.lastName}.
        </p>
        <small>Vehicle ID: {vehicleId}</small>
      </div>
      <BookingForm
        vehicleToBook={vehicleToBook}
        renter={{
          name: `${session.user.firstName ?? ""} ${session.user.lastName ?? ""}`.trim(),
          email: session.user.email ?? "",
          phone: session.user.phoneNumber ?? "",
        }}
      />
    </main>
  );
};

export default BookingPage;
