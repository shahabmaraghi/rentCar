import { NextResponse } from "next/server";
import { toErrorResponse } from "@/server/http";
import { getVehiclesByUserId } from "@/server/vehicles";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  _req: Request,
  context: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await context.params;
    return NextResponse.json(await getVehiclesByUserId(userId));
  } catch (error) {
    return toErrorResponse(error);
  }
}
