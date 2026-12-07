import { noContent, requireUser, toErrorResponse } from "@/server/http";
import { updatePassword } from "@/server/users";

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
    await updatePassword(id, actor.id, body.currentPassword ?? "", body.newPassword ?? "");
    return noContent();
  } catch (error) {
    return toErrorResponse(error);
  }
}
