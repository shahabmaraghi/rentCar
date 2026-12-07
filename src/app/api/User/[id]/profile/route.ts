import { NextResponse } from "next/server";
import { requireUser, toErrorResponse } from "@/server/http";
import { updateProfile } from "@/server/users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireUser(req, ["User"]);
    const { id } = await context.params;
    const body = await req.json();
    const user = await updateProfile(id, actor.id, body);

    return NextResponse.json(user);
  } catch (error) {
    return toErrorResponse(error);
  }
}
