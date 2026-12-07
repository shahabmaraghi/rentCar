import { NextResponse } from "next/server";
import { requireUser, toErrorResponse } from "@/server/http";
import { getLatestSubscription } from "@/server/subscriptions";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  req: Request,
  context: { params: Promise<{ userId: string }> }
) {
  try {
    await requireUser(req, ["User"]);
    const { userId } = await context.params;
    return NextResponse.json(await getLatestSubscription(userId));
  } catch (error) {
    return toErrorResponse(error);
  }
}
