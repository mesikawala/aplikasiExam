import { NextResponse } from "next/server";
import {
  checkLoginRateLimit,
  clearLoginRateLimit,
  getClientRateLimitKey,
  recordFailedLoginAttempt,
} from "@/lib/auth/rate-limit";
import { authenticateUser } from "@/lib/auth/service";
import {
  getSessionCookieOptions,
  isHttpsRequest,
  signSessionToken,
} from "@/lib/auth/session";
import { loginSchema } from "@/lib/validations/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      const firstError =
        parsed.error.issues[0]?.message ?? "Data login tidak valid.";
      return NextResponse.json(
        { success: false, message: firstError },
        { status: 400 }
      );
    }

    const rateKey = getClientRateLimitKey(
      request,
      parsed.data.accountType === "TEACHER"
        ? "TEACHER:" + parsed.data.identifier
        : parsed.data.accountType === "STUDENT"
          ? "STUDENT:" + parsed.data.nisn
          : parsed.data.accountType === "AUTO"
            ? "LOGIN:" + parsed.data.identifier + ":" + parsed.data.nisn
          : "ADMIN:" + parsed.data.identifier
    );
    const rateStatus = checkLoginRateLimit(rateKey);
    if (!rateStatus.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Terlalu banyak percobaan login. Silakan coba lagi dalam ${rateStatus.retryAfterSec} detik.`,
        },
        { status: 429 }
      );
    }

    const result = await authenticateUser(
      parsed.data.identifier,
      parsed.data.password,
      parsed.data.nisn,
      parsed.data.accountType
    );

    if (!result.success || !result.user) {
      recordFailedLoginAttempt(rateKey);
      return NextResponse.json(
        { success: false, message: result.message },
        { status: 401 }
      );
    }

    clearLoginRateLimit(rateKey);

    const token = await signSessionToken(result.user);
    const cookieOptions = getSessionCookieOptions(
      isHttpsRequest(request),
      result.user.role
    );
    const response = NextResponse.json({
      success: true,
      message: result.message,
      user: result.user,
      redirectTo: result.redirectTo,
    });

    response.cookies.set(cookieOptions.name, token, {
      httpOnly: cookieOptions.httpOnly,
      sameSite: cookieOptions.sameSite,
      secure: cookieOptions.secure,
      path: cookieOptions.path,
      maxAge: cookieOptions.maxAge,
    });

    return response;
  } catch {
    return NextResponse.json(
      { success: false, message: "Terjadi kesalahan saat memproses login." },
      { status: 500 }
    );
  }
}
