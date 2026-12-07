import { NextResponse } from "next/server";
import { pageParams, paginationMeta, requireUser, toErrorResponse } from "@/server/http";
import { createVehicle, listVehicles, readVehicleForm } from "@/server/vehicles";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function optionalNumber(value: string | null) {
  if (value === null || value === "") return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

export async function GET(req: Request) {
  try {
    const searchParams = new URL(req.url).searchParams;
    const { pageNumber, pageSize } = pageParams(searchParams);
    const result = await listVehicles({
      pageNumber,
      pageSize,
      type: optionalNumber(searchParams.get("Type") ?? searchParams.get("type")),
      modelName:
        searchParams.get("ModelName") ?? searchParams.get("modelName") ?? undefined,
      latitude: optionalNumber(
        searchParams.get("Latitude") ?? searchParams.get("latitude")
      ),
      longitude: optionalNumber(
        searchParams.get("Longitude") ?? searchParams.get("longitude")
      ),
      maxDistanceKm: optionalNumber(
        searchParams.get("MaxDistanceKm") ?? searchParams.get("maxDistanceKm")
      ),
    });

    return NextResponse.json(result.data, {
      headers: {
        "X-Pagination": JSON.stringify(
          paginationMeta(result.totalCount, pageSize, pageNumber)
        ),
      },
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser(req, ["Admin"]);
    const vehicle = await createVehicle(actor.id, await readVehicleForm(req));
    return NextResponse.json(vehicle, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
