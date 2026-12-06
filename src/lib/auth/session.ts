import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getAuthSecretString } from "@/lib/auth/crypto";
import type { SessionUser } from "@/types/auth";

export const SESSION_COOKIE_NAME = "edutest_session";
const STAFF_SESSION_DURATION_SECONDS = 60 * 60 * 8; // 8 jam
const STUDENT_SESSION_DURATION_SECONDS = 60 * 60 * 3; // 3 jam

function getJwtSecret(): Uint8Array {
  return new TextEncoder().encode(getAuthSecretString());
}

/**
 * Signs a verified JWT session token containing the SessionUser payload.
 */
export async function signSessionToken(user: SessionUser): Promise<string> {
  const duration =
    user.role === "STUDENT"
      ? STUDENT_SESSION_DURATION_SECONDS
      : STAFF_SESSION_DURATION_SECONDS;

  return new SignJWT({ user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${duration}s`)
    .sign(getJwtSecret());
}

/**
 * Verifies a session JWT token and returns the SessionUser payload or null.
 */
export async function verifySessionToken(
  token: string | undefined
): Promise<SessionUser | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    const user = payload.user as SessionUser | undefined;
    if (!user || !user.id || !user.role) return null;
    return user;
  } catch {
    return null;
  }
}

/**
 * Reads and verifies the current authenticated user from HTTP-only cookies.
 */
export async function getCurrentSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function isHttpsRequest(request: Request): boolean {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) {
    return forwardedProto.split(",")[0].trim() === "https";
  }
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return process.env.NODE_ENV === "production";
  }
}

export function getSessionCookieOptions(
  secure: boolean,
  role?: SessionUser["role"]
) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: "/",
    maxAge:
      role === "STUDENT"
        ? STUDENT_SESSION_DURATION_SECONDS
        : STAFF_SESSION_DURATION_SECONDS,
  };
}
