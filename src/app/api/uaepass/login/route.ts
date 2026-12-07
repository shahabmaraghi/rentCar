import { NextResponse } from "next/server";
import { authorizationUrl, createLoginState } from "@/server/uaepass";
import { safeCallbackUrl } from "@/lib/roles";

export async function GET(request: Request) {
  const next = safeCallbackUrl(new URL(request.url).searchParams.get("next") ?? undefined);
  const state = createLoginState();
  const response = NextResponse.redirect(authorizationUrl(state));
  const secure = process.env.NODE_ENV === "production";
  response.cookies.set("uaepass_state", state, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
    secure,
  });
  response.cookies.set("uaepass_next", next, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
    secure,
  });
  return response;
}
