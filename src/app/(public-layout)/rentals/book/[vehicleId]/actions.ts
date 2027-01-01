"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { actionClient } from "@/lib/safe-action";
import { bookingCreationSchema } from "@/schemas/booking.schema";
import { createBooking } from "@/server/bookings";
import { ApiError } from "@/server/http";

export const createBookingAction = actionClient
  .inputSchema(bookingCreationSchema)
  .action(async ({ parsedInput }) => {
    const session = await getServerSession(authOptions);
    if (!session?.user.id) {
      throw new Error("Sign in to book a vehicle.");
    }

    try {
      return await createBooking(session.user.id, {
        startTime: new Date(parsedInput.startTime).toISOString(),
        endTime: new Date(parsedInput.endTime).toISOString(),
        bookerPhone: parsedInput.bookerPhone,
        vehicleId: parsedInput.vehicleId,
      });
    } catch (error) {
      if (error instanceof ApiError) {
        throw new Error(error.message);
      }
      throw error;
    }
  });
