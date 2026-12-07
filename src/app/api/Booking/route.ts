import { NextResponse } from "next/server";
import { createBooking, listBookings } from "@/server/bookings";
import { pageParams, paginationMeta, requireUser, toErrorResponse } from "@/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    await requireUser(req, ["Admin"]);
    const { pageNumber, pageSize } = pageParams(new URL(req.url).searchParams);
    const result = await listBookings(pageNumber, pageSize);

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
    const actor = await requireUser(req, ["User"]);
    const booking = await createBooking(actor.id, await req.json());
    return NextResponse.json(booking, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
