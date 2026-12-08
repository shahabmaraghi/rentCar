import { getToken } from "next-auth/jwt";
import { NextRequest, NextResponse } from "next/server";
import { authSecret } from "@/lib/auth-secret";
import { isAdmin, safeCallbackUrl } from "@/lib/roles";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip processing for API routes and server actions
  if (
    pathname.startsWith("/api") ||
    request.headers.get("next-action") !== null
  ) {
    return NextResponse.next();
  }

  const token = await getToken({
    req: request,
    secret: authSecret(),
  });

  // If the user is not authenticated
  if (!token) {
    if (pathname.startsWith("/dashboard")) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    return NextResponse.next();
  }

  const roles = (token as { roles?: unknown }).roles;
  const admin = isAdmin(roles);

  if (pathname.startsWith("/dashboard/vehicles") && !admin) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (pathname === "/dashboard/settings" && !admin) {
    return NextResponse.redirect(
      new URL("/dashboard/settings/profile", request.url)
    );
  }

  if (pathname == "/login" || pathname === "/register") {
    const callbackUrl = safeCallbackUrl(
      request.nextUrl.searchParams.get("callbackUrl") ?? undefined
    );
    return NextResponse.redirect(new URL(callbackUrl, request.url));
  }
  // Allow access to all other routes
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * 1. /api/* (API routes)
     * 2. /_next/* (Next.js internals)
     * 3. /static/* (static files)
     * 4. /_vercel/* (Vercel internals)
     * 5. /favicon.ico, /sitemap.xml (common static files)
     */
    "/((?!api|_next|_vercel|static|favicon.ico|sitemap.xml).*)",
    "/dashboard/:path*",
  ],
};
