import { NextResponse } from "next/server";
import { toErrorResponse } from "@/server/http";
import { getTierById } from "@/server/subscriptions";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const tier = await getTierById(Number(id));

    if (!tier) return new NextResponse(null, { status: 404 });

    return NextResponse.json(tier);
  } catch (error) {
    return toErrorResponse(error);
  }
}
