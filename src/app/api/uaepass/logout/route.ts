import { NextResponse } from "next/server";
import { logoutUrl } from "@/server/uaepass";

export async function GET() {
  return NextResponse.redirect(logoutUrl());
}
