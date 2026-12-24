import { NextResponse, type NextRequest } from "next/server";

/**
 * Server-side route protection for /admin.
 *
 * Requires a Supabase auth session cookie (presence + unexpired JWT payload).
 * This is UX/routing protection only — the real authorization is in Postgres:
 * every admin query goes through RLS `is_admin()` policies, and PostgREST
 * verifies the JWT signature. A forged cookie therefore yields zero rows and
 * "access denied", never privileged data.
 *
 * First admin is granted manually via SQL on `admin_roles` (documented in
 * docs/SUPABASE.md) — never automatically, never from user metadata.
 */
const AUTH_COOKIE_RE = /sb-[a-z0-9]+-auth-token=/;

function jwtExpired(cookieValue: string): boolean {
  try {
    const raw = decodeURIComponent(cookieValue);
    const token = JSON.parse(raw) as { access_token?: string } | string;
    const jwt = typeof token === "string" ? token : token.access_token;
    if (!jwt) return true;
    const payloadB64 = jwt.split(".")[1];
    const json = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as {
      exp?: number;
    };
    if (!json.exp) return false;
    return json.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    const authCookie = request.cookies.getAll().find((c) => AUTH_COOKIE_RE.test(`${c.name}=`));
    if (!authCookie || jwtExpired(authCookie.value)) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("next", "/admin");
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
