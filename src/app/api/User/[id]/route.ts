import { NextResponse } from "next/server";
import { requireUser, toErrorResponse } from "@/server/http";
import { getUserById } from "@/server/users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireUser(req, ["User"]);
    const { id } = await context.params;
    const user = await getUserById(id);

    if (!user) return new NextResponse(null, { status: 404 });

    return NextResponse.json(user);
  } catch (error) {
    return toErrorResponse(error);
  }
}
