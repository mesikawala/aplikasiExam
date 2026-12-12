import { NextResponse, type NextRequest } from "next/server";
import { ROLE_HOME_PATH } from "@/config/navigation";
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth/session";
import type { UserRole } from "@/types/auth";

const PROTECTED_ROLE_PREFIXES: Array<{ prefix: string; role: UserRole }> = [
  { prefix: "/admin", role: "ADMIN" },
  { prefix: "/guru", role: "TEACHER" },
  { prefix: "/siswa", role: "STUDENT" },
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const sessionUser = await verifySessionToken(token);

  if (pathname === "/") {
    if (sessionUser) {
      return NextResponse.redirect(
        new URL(ROLE_HOME_PATH[sessionUser.role], request.url)
      );
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (pathname === "/login") {
    // The page checks the account's current database status before redirecting.
    // A valid but disabled JWT must be allowed to reach the login form.
    return NextResponse.next();
  }

  if (pathname.startsWith("/dashboard")) {
    if (!sessionUser) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.redirect(
      new URL(ROLE_HOME_PATH[sessionUser.role], request.url)
    );
  }

  const matchedRule = PROTECTED_ROLE_PREFIXES.find((rule) =>
    pathname.startsWith(rule.prefix)
  );

  if (matchedRule) {
    if (!sessionUser) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (sessionUser.role !== matchedRule.role) {
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/admin/:path*",
    "/guru/:path*",
    "/siswa/:path*",
    "/dashboard/:path*",
    "/login",
  ],
};
