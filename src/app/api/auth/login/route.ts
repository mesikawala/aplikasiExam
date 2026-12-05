import { NextResponse } from "next/server";
import { authenticateUser } from "@/lib/auth/service";
import {
  getSessionCookieOptions,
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

    const result = await authenticateUser(
      parsed.data.identifier,
      parsed.data.password
    );

    if (!result.success || !result.user) {
      return NextResponse.json(
        { success: false, message: result.message },
        { status: 401 }
      );
    }

    const token = await signSessionToken(result.user);
    const response = NextResponse.json({
      success: true,
      message: result.message,
      user: result.user,
      redirectTo: result.redirectTo,
    });

    response.cookies.set(getSessionCookieOptions().name, token, {
      httpOnly: getSessionCookieOptions().httpOnly,
      sameSite: getSessionCookieOptions().sameSite,
      secure: getSessionCookieOptions().secure,
      path: getSessionCookieOptions().path,
      maxAge: getSessionCookieOptions().maxAge,
    });

    return response;
  } catch {
    return NextResponse.json(
      { success: false, message: "Terjadi kesalahan saat memproses login." },
      { status: 500 }
    );
  }
}

