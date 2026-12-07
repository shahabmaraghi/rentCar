import { NextResponse } from "next/server";
import { requireUser, toErrorResponse } from "@/server/http";
import { createTier, listTiers } from "@/server/subscriptions";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    return NextResponse.json(await listTiers());
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(req: Request) {
  try {
    await requireUser(req, ["Admin"]);
    const tier = await createTier(await req.json());
    return NextResponse.json(tier, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
