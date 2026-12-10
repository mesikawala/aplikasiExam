import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { encryptSecretText, generateReadableToken } from "@/lib/auth/crypto";
import { hashPassword } from "@/lib/auth/password";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ teacherId: string }>;
};

export async function POST(_request: Request, context: RouteContext) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { success: false, message: "Sesi login tidak ditemukan." },
      { status: 401 }
    );
  }
  if (session.role !== "ADMIN") {
    return NextResponse.json(
      { success: false, message: "Hanya Admin yang dapat mereset token guru." },
      { status: 403 }
    );
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { success: false, message: "Database Supabase belum dikonfigurasi." },
      { status: 503 }
    );
  }

  const { teacherId } = await context.params;

  try {
    const teacher = await prisma.teacher.findUnique({
      where: { id: teacherId },
      select: { id: true, user: { select: { id: true, role: true } } },
    });
    if (!teacher) {
      return NextResponse.json(
        { success: false, message: "Data guru tidak ditemukan." },
        { status: 404 }
      );
    }
    if (!teacher.user || teacher.user.role !== "TEACHER") {
      return NextResponse.json(
        { success: false, message: "Akun login guru tidak terhubung. Periksa data akun guru." },
        { status: 409 }
      );
    }

    const token = generateReadableToken(10);
    const passwordHash = await hashPassword(token);

    // Nested write keeps the encrypted display token and login hash in sync atomically.
    await prisma.teacher.update({
      where: { id: teacher.id },
      data: {
        loginTokenEncrypted: encryptSecretText(token),
        user: { update: { passwordHash } },
      },
    });

    return NextResponse.json(
      { success: true, token },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json(
        { success: false, message: "Data guru atau akun login tidak ditemukan." },
        { status: 404 }
      );
    }
    console.error("[AdminTeacherTokenPOST] Gagal mereset token guru:", error);
    return NextResponse.json(
      { success: false, message: "Gagal mereset token guru." },
      { status: 500, headers: { "Cache-Control": "no-store, private" } }
    );
  }
}
