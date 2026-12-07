import { NextResponse } from "next/server";
import { deleteVehicleImage, listVehicleImages } from "@/server/accounts";
import { noContent, toErrorResponse } from "@/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    return NextResponse.json(await listVehicleImages(id));
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await deleteVehicleImage(id);
    return noContent();
  } catch (error) {
    return toErrorResponse(error);
  }
}
