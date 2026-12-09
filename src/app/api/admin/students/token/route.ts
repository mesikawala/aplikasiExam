import { NextResponse } from "next/server";
import {
  ADMIN_CLASS_GROUPS,
  GRADE_TO_LEVEL,
  MAJOR_NAMES,
} from "@/config/classes";
import {
  encryptSecretText,
  generateReadableToken,
} from "@/lib/auth/crypto";
import { hashPassword } from "@/lib/auth/password";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

const DEFAULT_TOKEN_DURATION_MINUTES = 90; // 1,5 jam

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

    // Ensure shared records once, outside an interactive transaction. The old
    // flow repeated these lookups and upserts for all six classes while holding
    // one transaction open, which could exceed Prisma's transaction timeout.
    let academicYear = await prisma.academicYear.findFirst({
      where: { isActive: true },
    });

    if (!academicYear) {
      academicYear = await prisma.academicYear.upsert({
        where: { name: "2026/2027" },
        update: { isActive: true },
        create: {
          name: "2026/2027",
          startDate: new Date("2026-07-13"),
          endDate: new Date("2027-06-25"),
          isActive: true,
        },
      });
    }

    const majors = await Promise.all(
      (["RPL", "AKL"] as const).map((code) =>
        prisma.major.upsert({
          where: { code },
          update: {},
          create: { code, name: MAJOR_NAMES[code] },
          select: { id: true, code: true },
        })
      )
    );
    const majorIds = new Map(majors.map((major) => [major.code, major.id]));

    const classRecords = await Promise.all(
      ADMIN_CLASS_GROUPS.map((group) => {
        const name = `${group.grade} ${group.code}`;
        const majorId = majorIds.get(group.code);

        if (!majorId) {
          throw new Error(`Jurusan ${group.code} tidak berhasil disiapkan.`);
        }

        return prisma.class.upsert({
          where: {
            name_academicYearId: {
              name,
              academicYearId: academicYear.id,
            },
          },
          update: {
            majorId,
            gradeLevel: GRADE_TO_LEVEL[group.grade],
          },
          create: {
            name,
            gradeLevel: GRADE_TO_LEVEL[group.grade],
            majorId,
            academicYearId: academicYear.id,
          },
          select: { id: true },
        });
      })
    );

    const activeStudentCount = await prisma.student.count({
      where: { user: { isActive: true } },
    });

    // updateMany is a single atomic statement: every class receives the same
    // token or none do. It also keeps the actual write transaction short.
    const tokenUpdate = await prisma.class.updateMany({
      where: { id: { in: classRecords.map(({ id }) => id) } },
      data: {
        examTokenHash,
        examTokenEncrypted,
        examTokenExpiresAt,
      },
    });

    if (tokenUpdate.count !== ADMIN_CLASS_GROUPS.length) {
      throw new Error(
        `Token hanya diperbarui untuk ${tokenUpdate.count} dari ${ADMIN_CLASS_GROUPS.length} kelas.`
      );
    }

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
