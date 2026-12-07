import { NextResponse } from "next/server";
import { getBookingsByUserId } from "@/server/bookings";
import { pageParams, paginationMeta, requireUser, toErrorResponse } from "@/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  req: Request,
  context: { params: Promise<{ userId: string }> }
) {
  try {
    await requireUser(req, ["User"]);
    const { userId } = await context.params;
    const { pageNumber, pageSize } = pageParams(new URL(req.url).searchParams);
    const result = await getBookingsByUserId(userId, pageNumber, pageSize);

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
