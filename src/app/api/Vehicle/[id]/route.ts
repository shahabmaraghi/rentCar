import { NextResponse } from "next/server";
import { requireUser, toErrorResponse } from "@/server/http";
import {
  deleteVehicle,
  getVehicleById,
  readVehicleForm,
  updateVehicle,
} from "@/server/vehicles";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const vehicle = await getVehicleById(id);

    if (!vehicle) return new NextResponse(null, { status: 404 });

    return NextResponse.json(vehicle);
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireUser(req, ["Admin"]);
    const { id } = await context.params;
    return NextResponse.json(
      await updateVehicle(id, actor.id, await readVehicleForm(req))
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireUser(req, ["Admin"]);
    const { id } = await context.params;
    return NextResponse.json(await deleteVehicle(id, actor.id));
  } catch (error) {
    return toErrorResponse(error);
  }
}
