import { NextResponse } from "next/server";
import { ApiError, requireUser, toErrorResponse } from "@/server/http";
import { getUserStats } from "@/server/users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireUser(req);
    const { id } = await context.params;
    const admin = actor.roles.includes("Admin") || actor.roles.includes("SuperAdmin");
    if (actor.id !== id && !admin) {
      throw new ApiError("Forbidden", 403);
    }
    return NextResponse.json(await getUserStats(id));
  } catch (error) {
    return toErrorResponse(error);
  }
}
