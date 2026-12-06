import { NextResponse } from "next/server";
import {
  encryptSecretText,
  generateReadableToken,
} from "@/lib/auth/crypto";
import { hashPassword } from "@/lib/auth/password";
import { getCurrentSession } from "@/lib/auth/session";
import { ensureClassRecord } from "@/lib/db/classes";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { classTokenSchema } from "@/lib/validations/class-token";

const DEFAULT_TOKEN_DURATION_MINUTES = 120; // 2 jam

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json(
        { success: false, message: "Sesi login tidak ditemukan." },
        { status: 401 }
      );
    }

    if (session.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Hanya Admin yang dapat membuat token kelas." },
        { status: 403 }
      );
    }

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        {
          success: false,
          message: "Database Supabase belum dikonfigurasi pada DATABASE_URL.",
        },
        { status: 503 }
      );
    }

    const body = await request.json();
    const parsed = classTokenSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message ?? "Data kelas tidak valid.",
        },
        { status: 400 }
      );
    }

    const { grade, majorCode, durationMinutes } = parsed.data;
    const ttlMinutes = durationMinutes ?? DEFAULT_TOKEN_DURATION_MINUTES;
    const rawToken = generateReadableToken(6);
    const examTokenHash = await hashPassword(rawToken);
    const examTokenEncrypted = encryptSecretText(rawToken);
    const examTokenExpiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

    const result = await prisma.$transaction(async (tx) => {
      const { classRecord, className } = await ensureClassRecord(
        tx,
        grade,
        majorCode
      );

      await tx.class.update({
        where: { id: classRecord.id },
        data: {
          examTokenHash,
          examTokenEncrypted,
          examTokenExpiresAt,
        },
      });

      return { className };
    });

    return NextResponse.json(
      {
        success: true,
        message: `Token kelas ${result.className} berhasil dibuat (berlaku ${ttlMinutes} menit).`,
        className: result.className,
        token: rawToken,
        expiresAt: examTokenExpiresAt.toISOString(),
      },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    console.error("[AdminClassTokenPOST] Gagal membuat token kelas:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Terjadi kesalahan saat membuat token kelas di Supabase.",
      },
      { status: 500 }
    );
  }
}

