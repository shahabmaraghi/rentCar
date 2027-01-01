"use server";

import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { isAdmin } from "@/lib/roles";
import { actionClient } from "@/lib/safe-action";
import { confirmPickup } from "@/server/pickup";
import { ApiError } from "@/server/http";

const pickupScanSchema = z.object({
  token: z.string().min(8),
  bookingId: z.string().optional(),
});

async function requireStaff() {
  const session = await getServerSession(authOptions);
  if (!session?.user.id) {
    throw new Error("Sign in as staff to confirm pickup.");
  }
  if (!isAdmin(session.user.roles)) {
    throw new Error("Only staff can confirm pickup.");
  }
  return session.user.id;
}

export const confirmPickupAction = actionClient
  .inputSchema(pickupScanSchema)
  .action(async ({ parsedInput }) => {
    const actorId = await requireStaff();

    try {
      const result = await confirmPickup(
        parsedInput.token,
        actorId,
        parsedInput.bookingId
      );
      revalidatePath("/dashboard/bookings");
      revalidatePath("/dashboard/pickup");
      revalidatePath(`/rentals/booking/${result.bookingId}`);
      return result;
    } catch (error) {
      if (error instanceof ApiError) throw new Error(error.message);
      throw error;
    }
  });

export async function confirmPickupFormAction(formData: FormData) {
  const token = String(formData.get("token") || "");
  const actorId = await requireStaff();

  try {
    const result = await confirmPickup(token, actorId);
    revalidatePath("/dashboard/bookings");
    revalidatePath("/dashboard/pickup");
    revalidatePath(`/rentals/booking/${result.bookingId}`);
  } catch (error) {
    const message =
      error instanceof ApiError || error instanceof Error
        ? error.message
        : "Pickup could not be confirmed.";
    redirect(`/pickup/${encodeURIComponent(token)}?notice=${encodeURIComponent(message)}`);
  }

  redirect(`/pickup/${encodeURIComponent(token)}?confirmed=1`);
}
