import { NextResponse } from "next/server";
import { addRoleToUser } from "@/server/accounts";
import { requireUser, toErrorResponse } from "@/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    await requireUser(req, ["Admin"]);
    const body = await req.json();
    const url = new URL(req.url);
    const role = typeof body === "string" ? body : body?.role;
    const userId =
      typeof body === "object" && body?.userId
        ? body.userId
        : url.searchParams.get("userId");

    return NextResponse.json(await addRoleToUser(role, userId ?? undefined));
  } catch (error) {
    return toErrorResponse(error);
  }
}
