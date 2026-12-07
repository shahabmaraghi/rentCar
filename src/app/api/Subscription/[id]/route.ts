import { NextResponse } from "next/server";
import { requireUser, toErrorResponse } from "@/server/http";
import { getSubscriptionById } from "@/server/subscriptions";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireUser(req, ["User"]);
    const { id } = await context.params;
    const subscription = await getSubscriptionById(id);

    if (!subscription) return new NextResponse(null, { status: 404 });

    return NextResponse.json(subscription);
  } catch (error) {
    return toErrorResponse(error);
  }
}
