import { NextResponse } from "next/server";
import { ADMIN_CLASS_GROUPS } from "@/config/classes";
import {
  encryptSecretText,
  generateReadableToken,
} from "@/lib/auth/crypto";
import { hashPassword } from "@/lib/auth/password";
import { getCurrentSession } from "@/lib/auth/session";
import { ensureClassRecord } from "@/lib/db/classes";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

const DEFAULT_TOKEN_DURATION_MINUTES = 120; // 2 jam

export async function POST() {
  const session = await getCurrentSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json(
      { success: false, message: "Akses ditolak." },
      { status: 403 }
    );
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { success: false, message: "Database belum dikonfigurasi." },
      { status: 503 }
    );
  }

  try {
    const loginToken = generateReadableToken(6);
    const examTokenHash = await hashPassword(loginToken);
    const examTokenEncrypted = encryptSecretText(loginToken);
    const examTokenExpiresAt = new Date(
      Date.now() + DEFAULT_TOKEN_DURATION_MINUTES * 60 * 1000
    );

    const activeStudentCount = await prisma.$transaction(async (tx) => {
      for (const group of ADMIN_CLASS_GROUPS) {
        const { classRecord } = await ensureClassRecord(
          tx,
          group.grade,
          group.code
        );
        await tx.class.update({
          where: { id: classRecord.id },
          data: {
            examTokenHash,
            examTokenEncrypted,
            examTokenExpiresAt,
          },
        });
      }

      return tx.student.count({
        where: { user: { isActive: true } },
      });
    });

    return NextResponse.json(
      {
        success: true,
        loginToken,
        studentCount: activeStudentCount,
        expiresAt: examTokenExpiresAt.toISOString(),
      },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    console.error("[AdminStudentsTokenPOST] Gagal membuat token:", error);
    return NextResponse.json(
      { success: false, message: "Gagal membuat token login." },
      { status: 500 }
    );
  }
}
