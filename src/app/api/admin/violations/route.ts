import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

const reviewSchema = z.object({
  violationId: z.string().min(1).max(128),
  decision: z.enum(["APPROVED", "REJECTED"]),
  adminNote: z.string().trim().max(500).optional(),
});
const deleteSchema = z.object({
  violationIds: z.array(z.string().min(1).max(128)).min(1).max(100),
}).refine((data) => new Set(data.violationIds).size === data.violationIds.length);

function privateJson(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, private" },
  });
}

function getAttemptDeadline(startedAt: Date, durationMinutes: number, examEndAt: Date) {
  return new Date(Math.min(
    startedAt.getTime() + durationMinutes * 60_000,
    examEndAt.getTime(),
  ));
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
      where: { archivedAt: null },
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
        examination: { select: { title: true, endAt: true, durationMinutes: true, subject: { select: { name: true } } } },
        attempt: { select: { status: true, startedAt: true } },
      },
    });
    const now = new Date();
    return privateJson({
      success: true,
      violations: violations.map((violation) => ({
        id: violation.id,
        reason: violation.reason,
        status: violation.status,
        detectedAt: violation.detectedAt.toISOString(),
        resolvedAt: violation.resolvedAt?.toISOString() ?? null,
        adminNote: violation.adminNote,
        attemptActive: violation.attempt.status === "IN_PROGRESS" && now < getAttemptDeadline(
          violation.attempt.startedAt,
          violation.examination.durationMinutes,
          violation.examination.endAt,
        ),
        student: violation.student,
        examination: { title: violation.examination.title, subject: violation.examination.subject },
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
    const violation = await prisma.examViolation.findUnique({
      where: { id: parsed.data.violationId },
      select: {
        status: true,
        attemptId: true,
        resolvedAt: true,
        resolvedById: true,
        resolvedBy: { select: { fullName: true } },
        adminNote: true,
        attempt: {
          select: {
            status: true,
            startedAt: true,
            examination: { select: { durationMinutes: true, endAt: true } },
          },
        },
      },
    });
    if (!violation) return privateJson({ success: false, message: "Riwayat pelanggaran tidak ditemukan." }, 404);
    if (parsed.data.decision === "APPROVED") {
      const deadline = getAttemptDeadline(
        violation.attempt.startedAt,
        violation.attempt.examination.durationMinutes,
        violation.attempt.examination.endAt,
      );
      if (violation.attempt.status !== "IN_PROGRESS" || new Date() >= deadline) {
        return privateJson({ success: false, message: "Waktu ujian sudah berakhir. Siswa tidak dapat melanjutkan percobaan ini." }, 409);
      }
    }
    if (parsed.data.decision === "APPROVED" && !["PENDING", "REJECTED"].includes(violation.status)) {
      return privateJson({ success: false, message: "Hanya pelanggaran yang menunggu atau ditolak yang dapat diizinkan." }, 409);
    }
    if (parsed.data.decision === "REJECTED" && violation.status !== "PENDING") {
      return privateJson({ success: false, message: "Hanya pelanggaran yang menunggu persetujuan yang dapat ditolak." }, 409);
    }

    const now = new Date();
    const isReversal = parsed.data.decision === "APPROVED" && violation.status === "REJECTED";
    const auditNote = isReversal
      ? [
          violation.adminNote,
          `Penolakan oleh ${violation.resolvedBy?.fullName ?? "admin"} pada ${violation.resolvedAt?.toISOString() ?? "waktu tidak tercatat"} dibatalkan oleh ${session.fullName} pada ${now.toISOString()}.`,
          parsed.data.adminNote,
        ].filter(Boolean).join(" ").slice(-500)
      : parsed.data.adminNote || null;
    const result = await prisma.examViolation.updateMany({
      where: { id: parsed.data.violationId, status: violation.status },
      data: {
        status: parsed.data.decision,
        resolvedAt: now,
        resolvedById: session.id,
        activeLockKey: null,
        adminNote: auditNote,
      },
    });
    if (result.count === 0) {
      return privateJson({ success: false, message: "Pelanggaran sudah diproses atau tidak ditemukan." }, 409);
    }
    if (parsed.data.decision === "APPROVED") {
      await prisma.examAttempt.updateMany({
        where: { id: violation.attemptId, status: "IN_PROGRESS" },
        data: { lastHeartbeatAt: now },
      });
    }
    return privateJson({
      success: true,
      message: parsed.data.decision === "APPROVED"
        ? isReversal ? "Penolakan dibatalkan. Siswa dapat melanjutkan setelah kembali ke layar penuh." : "Siswa dapat melanjutkan setelah kembali ke layar penuh."
        : "Permintaan melanjutkan ujian ditolak.",
    });
  } catch (error) {
    console.error("[AdminViolationsPATCH] Gagal menyimpan keputusan:", error);
    return privateJson({ success: false, message: "Keputusan belum dapat disimpan." }, 500);
  }
}

export async function DELETE(request: Request) {
  const session = await getCurrentSession();
  if (!session) return privateJson({ success: false, message: "Sesi login tidak ditemukan." }, 401);
  if (session.role !== "ADMIN") return privateJson({ success: false, message: "Hanya admin yang dapat menghapus riwayat pelanggaran." }, 403);
  if (!isDatabaseConfigured()) return privateJson({ success: false, message: "Database belum dikonfigurasi." }, 503);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return privateJson({ success: false, message: "Pilihan riwayat tidak valid." }, 400);
  }
  const parsed = deleteSchema.safeParse(body);
  if (!parsed.success) return privateJson({ success: false, message: "Pilih 1–100 riwayat yang sudah diproses." }, 400);

  try {
    const existing = await prisma.examViolation.findMany({
      where: { id: { in: parsed.data.violationIds } },
      select: {
        id: true,
        status: true,
        archivedAt: true,
        attempt: { select: { status: true, startedAt: true, examination: { select: { durationMinutes: true, endAt: true } } } },
      },
    });
    if (existing.length !== parsed.data.violationIds.length) {
      return privateJson({ success: false, message: "Sebagian riwayat tidak ditemukan atau sudah dihapus. Muat ulang daftar lalu pilih lagi." }, 409);
    }
    if (existing.some((item) => item.status === "PENDING")) {
      return privateJson({ success: false, message: "Riwayat yang menunggu persetujuan tidak dapat dihapus. Proses dulu pelanggarannya." }, 409);
    }
    const now = new Date();
    const rejectedDuringExam = existing.some((item) => item.status === "REJECTED"
      && item.attempt.status === "IN_PROGRESS"
      && now < getAttemptDeadline(item.attempt.startedAt, item.attempt.examination.durationMinutes, item.attempt.examination.endAt));
    if (rejectedDuringExam) {
      return privateJson({ success: false, message: "Penolakan tidak dapat diarsipkan selama waktu ujian masih berjalan. Batalkan penolakan atau tunggu ujian berakhir." }, 409);
    }
    if (existing.some((item) => item.archivedAt !== null)) {
      return privateJson({ success: false, message: "Sebagian riwayat sudah dihapus dari daftar. Muat ulang lalu pilih lagi." }, 409);
    }

    const result = await prisma.examViolation.updateMany({
      where: {
        id: { in: parsed.data.violationIds },
        status: { in: ["APPROVED", "REJECTED"] },
      },
      data: { archivedAt: new Date() },
    });
    if (result.count !== parsed.data.violationIds.length) {
      return privateJson({ success: false, message: "Daftar riwayat berubah sebelum penghapusan selesai. Muat ulang lalu coba lagi." }, 409);
    }
    return privateJson({ success: true, deletedCount: result.count, message: `${result.count} riwayat dihapus dari daftar. Keputusan tetap disimpan untuk menjaga status ujian.` });
  } catch (error) {
    console.error("[AdminViolationsDELETE] Gagal menghapus riwayat:", error);
    return privateJson({ success: false, message: "Riwayat pelanggaran belum dapat dihapus." }, 500);
  }
}
