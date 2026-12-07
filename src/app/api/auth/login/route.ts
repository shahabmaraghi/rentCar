import { NextResponse } from "next/server";
import { toErrorResponse } from "@/server/http";
import { loginUser } from "@/server/users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    return NextResponse.json(await loginUser(await req.json()));
  } catch (error) {
    return toErrorResponse(error);
  }
}
