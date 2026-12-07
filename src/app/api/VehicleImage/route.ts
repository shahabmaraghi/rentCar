import { NextResponse } from "next/server";
import { createVehicleImage } from "@/server/accounts";
import { toErrorResponse } from "@/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const image = await createVehicleImage(await req.json());
    return NextResponse.json(image, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
