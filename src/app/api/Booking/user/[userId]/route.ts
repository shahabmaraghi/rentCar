import { NextResponse } from "next/server";
import { getBookingsByUserId } from "@/server/bookings";
import { ApiError, pageParams, paginationMeta, requireUser, toErrorResponse } from "@/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  req: Request,
  context: { params: Promise<{ userId: string }> }
) {
  try {
    const actor = await requireUser(req);
    const { userId } = await context.params;
    const admin = actor.roles.includes("Admin") || actor.roles.includes("SuperAdmin");
    if (actor.id !== userId && !admin) {
      throw new ApiError("Forbidden", 403);
    }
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
