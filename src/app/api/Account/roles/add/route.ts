import { NextResponse } from "next/server";
import { addRole } from "@/server/accounts";
import { requireUser, toErrorResponse } from "@/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    await requireUser(req, ["Admin"]);
    const body = await req.json();
    const role = typeof body === "string" ? body : body?.role;

    return NextResponse.json(await addRole(role));
  } catch (error) {
    return toErrorResponse(error);
  }
}
