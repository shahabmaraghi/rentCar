import { NextResponse } from "next/server";
import { isGatewayId } from "@/lib/payment-gateways";
import { attemptIdFromWebhook, reconcileFromWebhook } from "@/server/payments/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Covers renters who pay and close the tab. The body is never trusted: it only
 * says which payment to look up, and the gateway's own API confirms the result.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ gateway: string }> }
) {
  const { gateway } = await context.params;
  if (!isGatewayId(gateway)) return NextResponse.json({ message: "Not found" }, { status: 404 });

  const attemptId = attemptIdFromWebhook(gateway, await request.text());
  if (!attemptId) return NextResponse.json({ received: true });

  try {
    await reconcileFromWebhook(gateway, attemptId);
  } catch (error) {
    console.error(`Could not process a ${gateway} webhook`, attemptId, error);
    // An error status makes the gateway send the webhook again later.
    return NextResponse.json({ message: "Try again later." }, { status: 503 });
  }
  return NextResponse.json({ received: true });
}
