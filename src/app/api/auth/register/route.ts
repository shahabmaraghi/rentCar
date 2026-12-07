import { NextResponse } from "next/server";
import { toErrorResponse } from "@/server/http";
import { registerUser } from "@/server/users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    return NextResponse.json(await registerUser(await req.json()));
  } catch (error) {
    return toErrorResponse(error);
  }
}
