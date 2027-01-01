import { NextResponse } from "next/server";
import { currentAppBase } from "@/server/pickup";
import { bookingIdForAttempt, reconcileAttempt, resultPath } from "@/server/payments/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Context = { params: Promise<{ attemptId: string }> };

/**
 * The gateway sends the renter's browser here. The session is not needed: this
 * only asks the gateway for the real outcome, and the result page checks access.
 */
async function finish(attemptId: string, customerCancelled: boolean) {
  const bookingId = await bookingIdForAttempt(attemptId);
  if (bookingId) {
    try {
      await reconcileAttempt(attemptId, customerCancelled);
    } catch (error) {
      // The result page shows the payment as pending and checks again.
      console.error("Could not verify a returning payment", attemptId, error);
    }
  }

  const path = bookingId ? resultPath(bookingId, attemptId) : "/dashboard/bookings";
  // 303 turns the POST that PayTabs sends into a normal page load.
  return NextResponse.redirect(`${await currentAppBase()}${path}`, 303);
}

export async function GET(request: Request, context: Context) {
  const { attemptId } = await context.params;
  const outcome = new URL(request.url).searchParams.get("outcome") ?? "";
  return finish(attemptId, outcome.startsWith("cancelled"));
}

export async function POST(request: Request, context: Context) {
  const { attemptId } = await context.params;
  const form = await request.formData().catch(() => null);
  return finish(attemptId, form?.get("respStatus") === "C");
}
