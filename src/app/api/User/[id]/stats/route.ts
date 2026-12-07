import { NextResponse } from "next/server";
import { requireUser, toErrorResponse } from "@/server/http";
import { getUserStats } from "@/server/users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireUser(req, ["User"]);
    const { id } = await context.params;
    return NextResponse.json(await getUserStats(id));
  } catch (error) {
    return toErrorResponse(error);
  }
}
