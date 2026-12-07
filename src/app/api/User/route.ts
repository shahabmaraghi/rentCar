import { NextResponse } from "next/server";
import { requireUser, toErrorResponse } from "@/server/http";
import { listUsers } from "@/server/users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    await requireUser(req, ["Admin"]);
    return NextResponse.json(await listUsers());
  } catch (error) {
    return toErrorResponse(error);
  }
}
