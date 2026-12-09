import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

const reportSchema = z.object({
  reason: z.enum(["SPLIT_SCREEN", "APP_BACKGROUND"]),
});

function privateJson(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, private" },
  });
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "STUDENT") {
    return privateJson({ success: false, message: "Sesi siswa tidak ditemukan." }, 401);
  }
  if (!isDatabaseConfigured()) {
    return privateJson({ success: false, message: "Database belum dikonfigurasi." }, 503);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return privateJson({ success: false, message: "Data pelanggaran tidak valid." }, 400);
  }
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return privateJson({ success: false, message: "Jenis pelanggaran tidak valid." }, 400);
  }

  try {
    const student = await prisma.student.findUnique({
      where: { userId: session.id },
      select: { id: true },
    });
    if (!student) return privateJson({ success: false, message: "Data siswa tidak ditemukan." }, 404);

    const activeAttempts = await prisma.examAttempt.findMany({
      where: { studentId: student.id, status: "IN_PROGRESS" },
      select: { id: true, examinationId: true },
      orderBy: { startedAt: "desc" },
    });
    if (activeAttempts.length === 0) {
      return privateJson({ success: true, locked: false, message: "Tidak ada ujian aktif." });
    }

    let lockedAttempts = 0;
    for (const attempt of activeAttempts) {
      const latestViolation = await prisma.examViolation.findFirst({
        where: { attemptId: attempt.id },
        orderBy: { detectedAt: "desc" },
        select: { status: true },
      });
      if (latestViolation?.status === "REJECTED") continue;
      const pending = await prisma.examViolation.findFirst({
        where: { attemptId: attempt.id, status: "PENDING" },
        select: { id: true },
      });
      if (pending) {
        lockedAttempts += 1;
        continue;
      }

      try {
        await prisma.examViolation.create({
          data: {
            attemptId: attempt.id,
            studentId: student.id,
            examinationId: attempt.examinationId,
            reason: parsed.data.reason,
            activeLockKey: attempt.id,
          },
        });
        lockedAttempts += 1;
      } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") {
          throw error;
        }
        const racedPending = await prisma.examViolation.findFirst({
          where: { attemptId: attempt.id, status: "PENDING" },
          select: { id: true },
        });
        if (racedPending) lockedAttempts += 1;
      }
    }

    return privateJson({
      success: true,
      locked: lockedAttempts > 0,
      message: lockedAttempts > 0 ? "Ujian dikunci sementara. Minta persetujuan admin untuk melanjutkan." : "Percobaan ujian sudah ditolak admin.",
    }, lockedAttempts > 0 ? 202 : 200);
  } catch (error) {
    console.error("[StudentExamViolationsPOST] Gagal mencatat pelanggaran:", error);
    return privateJson({ success: false, message: "Pelanggaran belum dapat dicatat." }, 500);
  }
}
