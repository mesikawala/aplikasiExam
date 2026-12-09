import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

const reviewSchema = z.object({
  violationId: z.string().min(1).max(128),
  decision: z.enum(["APPROVED", "REJECTED"]),
  adminNote: z.string().trim().max(500).optional(),
});

function privateJson(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, private" },
  });
}

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return privateJson({ success: false, message: "Sesi login tidak ditemukan." }, 401);
  if (session.role !== "ADMIN") return privateJson({ success: false, message: "Hanya admin yang dapat melihat pelanggaran." }, 403);
  if (!isDatabaseConfigured()) return privateJson({ success: false, message: "Database belum dikonfigurasi." }, 503);

  try {
    const staleCutoff = new Date(Date.now() - 75_000);
    const staleAttempts = await prisma.examAttempt.findMany({
      where: { status: "IN_PROGRESS", lastHeartbeatAt: { lt: staleCutoff } },
      take: 100,
      select: { id: true, studentId: true, examinationId: true },
    });
    if (staleAttempts.length > 0) {
      const latestRows = await prisma.examViolation.findMany({
        where: { attemptId: { in: staleAttempts.map((attempt) => attempt.id) } },
        orderBy: { detectedAt: "desc" },
        select: { attemptId: true, status: true },
      });
      const latestStatus = new Map<string, string>();
      for (const row of latestRows) {
        if (!latestStatus.has(row.attemptId)) latestStatus.set(row.attemptId, row.status);
      }
      const staleToLock = staleAttempts.filter((attempt) => {
        const status = latestStatus.get(attempt.id);
        return status !== "PENDING" && status !== "REJECTED";
      });
      if (staleToLock.length > 0) {
        await prisma.examViolation.createMany({
          data: staleToLock.map((attempt) => ({
            attemptId: attempt.id,
            studentId: attempt.studentId,
            examinationId: attempt.examinationId,
            reason: "HEARTBEAT_TIMEOUT" as const,
            activeLockKey: attempt.id,
          })),
          skipDuplicates: true,
        });
      }
    }

    const violations = await prisma.examViolation.findMany({
      take: 100,
      orderBy: [{ status: "asc" }, { detectedAt: "desc" }],
      select: {
        id: true,
        reason: true,
        status: true,
        detectedAt: true,
        resolvedAt: true,
        adminNote: true,
        student: {
          select: {
            nisn: true,
            class: { select: { name: true, gradeLevel: true } },
            user: { select: { fullName: true } },
          },
        },
        examination: { select: { title: true, subject: { select: { name: true } } } },
      },
    });
    return privateJson({
      success: true,
      violations: violations.map((violation) => ({
        ...violation,
        detectedAt: violation.detectedAt.toISOString(),
        resolvedAt: violation.resolvedAt?.toISOString() ?? null,
      })),
    });
  } catch (error) {
    console.error("[AdminViolationsGET] Gagal memuat pelanggaran:", error);
    return privateJson({ success: false, message: "Daftar pelanggaran belum dapat dimuat." }, 500);
  }
}

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) return privateJson({ success: false, message: "Sesi login tidak ditemukan." }, 401);
  if (session.role !== "ADMIN") return privateJson({ success: false, message: "Hanya admin yang dapat memproses pelanggaran." }, 403);
  if (!isDatabaseConfigured()) return privateJson({ success: false, message: "Database belum dikonfigurasi." }, 503);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return privateJson({ success: false, message: "Data keputusan tidak valid." }, 400);
  }
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) return privateJson({ success: false, message: "Keputusan pelanggaran tidak valid." }, 400);

  try {
    let approvedAttemptId: string | null = null;
    if (parsed.data.decision === "APPROVED") {
      const violation = await prisma.examViolation.findUnique({
        where: { id: parsed.data.violationId },
        select: { status: true, attemptId: true, attempt: { select: { status: true } } },
      });
      if (violation?.status === "PENDING" && violation.attempt.status !== "IN_PROGRESS") {
        return privateJson({ success: false, message: "Waktu ujian sudah berakhir. Siswa tidak dapat melanjutkan percobaan ini." }, 409);
      }
      if (violation?.status === "PENDING") approvedAttemptId = violation.attemptId;
    }
    const result = await prisma.examViolation.updateMany({
      where: { id: parsed.data.violationId, status: "PENDING" },
      data: {
        status: parsed.data.decision,
        resolvedAt: new Date(),
        resolvedById: session.id,
        activeLockKey: null,
        adminNote: parsed.data.adminNote || null,
      },
    });
    if (result.count === 0) {
      return privateJson({ success: false, message: "Pelanggaran sudah diproses atau tidak ditemukan." }, 409);
    }
    if (approvedAttemptId) {
      await prisma.examAttempt.updateMany({
        where: { id: approvedAttemptId, status: "IN_PROGRESS" },
        data: { lastHeartbeatAt: new Date() },
      });
    }
    return privateJson({
      success: true,
      message: parsed.data.decision === "APPROVED" ? "Siswa dapat melanjutkan setelah kembali ke layar penuh." : "Permintaan melanjutkan ujian ditolak.",
    });
  } catch (error) {
    console.error("[AdminViolationsPATCH] Gagal menyimpan keputusan:", error);
    return privateJson({ success: false, message: "Keputusan belum dapat disimpan." }, 500);
  }
}
