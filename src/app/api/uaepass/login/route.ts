import { NextResponse } from "next/server";
import { safeCallbackUrl } from "@/lib/roles";
import { authorizationUrl, createLoginState } from "@/server/uaepass";

export async function GET(request: Request) {
  const next = safeCallbackUrl(
    new URL(request.url).searchParams.get("next") ?? undefined
  );
  const state = createLoginState();
  const response = NextResponse.redirect(authorizationUrl(state, request));
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const secure = forwardedProto === "https" || new URL(request.url).protocol === "https:";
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
