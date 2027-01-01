"use server";

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ApiError } from "@/server/http";
import { completeSimulatedPayment, startPayment } from "@/server/payments/service";

async function requireRenter(returnPath: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user.id) redirect(`/login?callbackUrl=${encodeURIComponent(returnPath)}`);
  return session.user.id;
}

export async function startPaymentAction(formData: FormData) {
  const bookingId = encodeURIComponent(String(formData.get("bookingId") || ""));
  const gateway = String(formData.get("gateway") || "");
  const payPath = `/rentals/booking/${bookingId}/pay`;
  const actorId = await requireRenter(payPath);

  let destination: string;
  try {
    destination = await startPayment(actorId, bookingId, gateway);
  } catch (error) {
    if (!(error instanceof ApiError)) console.error("Could not start a payment", error);
    const notice = error instanceof ApiError ? error.message : "The payment could not be started. Try again.";
    destination = `${payPath}?notice=${encodeURIComponent(notice)}`;
  }

  redirect(destination);
}

export async function completeTestPaymentAction(formData: FormData) {
  const bookingId = encodeURIComponent(String(formData.get("bookingId") || ""));
  const attemptId = String(formData.get("attemptId") || "");
  const requested = String(formData.get("outcome") || "");
  const outcome = requested === "approve" || requested === "decline" ? requested : "cancel";
  const payPath = `/rentals/booking/${bookingId}/pay`;
  const actorId = await requireRenter(payPath);

  let destination: string;
  try {
    destination = await completeSimulatedPayment(actorId, attemptId, outcome);
  } catch (error) {
    if (!(error instanceof ApiError)) console.error("Could not finish a test payment", error);
    const notice = error instanceof ApiError ? error.message : "The test payment could not be finished.";
    destination = `${payPath}?notice=${encodeURIComponent(notice)}`;
  }

  redirect(destination);
}
