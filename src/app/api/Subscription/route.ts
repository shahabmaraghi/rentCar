import { NextResponse } from "next/server";
import { requireUser, toErrorResponse } from "@/server/http";
import { createSubscription, listSubscriptions } from "@/server/subscriptions";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    await requireUser(req, ["Admin"]);
    return NextResponse.json(await listSubscriptions());
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(req: Request) {
  try {
    await requireUser(req, ["User"]);
    const subscription = await createSubscription(await req.json());
    return NextResponse.json(subscription, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
