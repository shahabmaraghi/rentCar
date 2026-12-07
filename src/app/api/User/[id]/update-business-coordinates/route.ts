import { noContent, requireUser, toErrorResponse } from "@/server/http";
import { updateBusinessCoordinates } from "@/server/users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireUser(req, ["User"]);
    const { id } = await context.params;
    const body = await req.json();
    await updateBusinessCoordinates(id, body.businessCoordinates ?? "");
    return noContent();
  } catch (error) {
    return toErrorResponse(error);
  }
}
