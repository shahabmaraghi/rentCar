import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { safeCallbackUrl } from "@/lib/roles";
import { ApiError } from "@/server/http";
import {
  UAE_PASS_LOGIN_CANCELLED,
  appBase,
  exchangeAuthorizationCode,
  fetchUserInfo,
  issueUaePassTicket,
  upsertUaePassUser,
} from "@/server/uaepass";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const base = appBase(request);
  const fail = (code: string) => NextResponse.redirect(`${base}/login?uaepass=${code}`);

  const error = url.searchParams.get("error");
  if (error) {
    const cancelled = error === "access_denied" || error === "cancelled" || error === "canceled";
    return fail(cancelled ? "cancelled" : "failed");
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const jar = await cookies();
  const savedState = jar.get("uaepass_state")?.value;
  const next = safeCallbackUrl(jar.get("uaepass_next")?.value);

  if (!code || !state || !savedState || state !== savedState) {
    console.error("UAE PASS callback rejected: missing or mismatched login state.");
    return fail("failed");
  }

  try {
    const accessToken = await exchangeAuthorizationCode(code, request);
    const profile = await fetchUserInfo(accessToken, request);
    const user = await upsertUaePassUser(profile);
    const ticket = await issueUaePassTicket(user.id, next);
    const response = NextResponse.redirect(
      `${base}/login/uaepass?ticket=${encodeURIComponent(ticket)}&next=${encodeURIComponent(next)}`
    );
    response.cookies.delete("uaepass_state");
    response.cookies.delete("uaepass_next");
    return response;
  } catch (caught) {
    if (caught instanceof ApiError && caught.message === UAE_PASS_LOGIN_CANCELLED) {
      return fail("cancelled");
    }
    console.error("UAE PASS login failed.", caught instanceof Error ? caught.message : caught);
    return fail("failed");
  }
}
