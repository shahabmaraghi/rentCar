"use server";

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ApiError } from "@/server/http";
import { payOwnInvoice } from "@/server/finance";

export async function payRentalAction(formData: FormData) {
  const bookingId = String(formData.get("bookingId") || "");
  const invoiceId = String(formData.get("invoiceId") || "");
  const session = await getServerSession(authOptions);
  if (!session?.user.id) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/rentals/booking/${bookingId}/pay`)}`);
  }

  try {
    await payOwnInvoice(session.user.id, invoiceId);
  } catch (error) {
    const code = error instanceof ApiError ? "blocked" : "failed";
    redirect(`/rentals/booking/${bookingId}/pay?notice=${code}`);
  }

  redirect(`/dashboard/finance/invoices/${invoiceId}`);
}
