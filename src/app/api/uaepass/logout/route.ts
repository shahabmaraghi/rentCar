import { NextResponse } from "next/server";
import { logoutUrl } from "@/server/uaepass";

export async function GET(request: Request) {
  return NextResponse.redirect(logoutUrl(request));
}
