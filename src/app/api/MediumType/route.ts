import { NextResponse } from "next/server";
import { requireUser, toErrorResponse } from "@/server/http";
import { createMediumType, listMediumTypes } from "@/server/subscriptions";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    await requireUser(req, ["Admin"]);
    return NextResponse.json(await listMediumTypes());
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(req: Request) {
  try {
    await requireUser(req, ["Admin"]);
    const body = await req.json();
    const mediumType = await createMediumType(body.name ?? body.Name);
    return NextResponse.json(mediumType, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
