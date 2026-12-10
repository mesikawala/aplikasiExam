import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { getClassViolationRows } from "@/lib/violations/teacher-data";

const decisionSchema = z.object({
  violationId: z.string().min(1).max(100),
  decision: z.enum(["APPROVED", "REJECTED"]),
});

function privateJson(body: object, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store, private" },
  });
}

async function authorizeTeacher() {
  const session = await getCurrentSession();
  if (!session) return { error: privateJson({ success: false, message: "Sesi login tidak ditemukan." }, 401) };
  if (session.role !== "TEACHER") return { error: privateJson({ success: false, message: "Akses ditolak." }, 403) };
  if (!session.classAccessId || !session.classAccessTokenExpiresAt) return { error: privateJson({ success: false, message: "Login kembali dengan token kelas untuk membuka halaman pengawas." }, 403) };
  if (!isDatabaseConfigured()) return { error: privateJson({ success: false, message: "Database belum dikonfigurasi." }, 503) };

  const tokenVersion = new Date(session.classAccessTokenExpiresAt);
  if (Number.isNaN(tokenVersion.getTime())) return { error: privateJson({ success: false, message: "Sesi pengawas tidak valid. Login kembali dengan token kelas." }, 403) };

  try {
    const [teacher, authorizedClass] = await Promise.all([
      prisma.teacher.findFirst({
        where: { userId: session.id, user: { isActive: true, role: "TEACHER" } },
        select: { id: true },
      }),
      prisma.class.findFirst({
        where: {
          id: session.classAccessId,
          academicYear: { isActive: true },
          examTokenHash: { not: null },
          examTokenExpiresAt: tokenVersion,
        },
        select: { id: true },
      }),
    ]);
    if (!teacher) return { error: privateJson({ success: false, message: "Akun guru tidak aktif." }, 403) };
    if (!authorizedClass) return { error: privateJson({ success: false, message: "Token kelas sudah direset. Login kembali dengan token terbaru." }, 403) };
    return { session, classId: authorizedClass.id };
  } catch (error) {
    console.error("[TeacherViolationsAPI] Gagal memeriksa akses:", error);
    return { error: privateJson({ success: false, message: "Akses pengawas belum dapat diverifikasi." }, 503) };
  }
}

export async function GET() {
  const access = await authorizeTeacher();
  if ("error" in access) return access.error;

  try {
    const violations = await getClassViolationRows(access.classId);
    return privateJson({ success: true, violations });
  } catch (error) {
    console.error("[TeacherViolationsAPI] Gagal memuat daftar pelanggaran:", error);
    return privateJson({ success: false, message: "Daftar pelanggaran belum dapat dimuat." }, 503);
  }
}

export async function PATCH(request: Request) {
  const access = await authorizeTeacher();
  if ("error" in access) return access.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return privateJson({ success: false, message: "Data keputusan tidak valid." }, 400);
  }
  const parsed = decisionSchema.safeParse(body);
  if (!parsed.success) return privateJson({ success: false, message: "Keputusan pelanggaran tidak valid." }, 400);

  try {
    const violation = await prisma.examViolation.findFirst({
      where: {
        id: parsed.data.violationId,
        archivedAt: null,
        examination: {
          academicYear: { isActive: true },
          status: { not: "ARCHIVED" },
        },
        student: { classId: access.classId },
      },
      select: {
        status: true,
        attemptId: true,
        resolvedAt: true,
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
    if (!violation) return privateJson({ success: false, message: "Pelanggaran tidak ditemukan untuk kelas yang tokennya kamu gunakan." }, 404);

    const deadline = new Date(violation.attempt.startedAt.getTime() + violation.attempt.examination.durationMinutes * 60_000);
    const attemptDeadline = deadline < violation.attempt.examination.endAt ? deadline : violation.attempt.examination.endAt;
    const attemptActive = violation.attempt.status === "IN_PROGRESS" && new Date() < attemptDeadline;

    if (parsed.data.decision === "APPROVED" && !attemptActive) {
      return privateJson({ success: false, message: "Waktu ujian sudah berakhir. Siswa tidak dapat melanjutkan percobaan ini." }, 409);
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
      ? `Penolakan oleh ${violation.resolvedBy?.fullName ?? "pengawas"} pada ${violation.resolvedAt?.toISOString() ?? "waktu tidak tercatat"} dibatalkan oleh ${access.session.fullName} pada ${now.toISOString()}. ${violation.adminNote ?? ""}`.slice(-500)
      : null;
    const updated = await prisma.examViolation.updateMany({
      where: {
        id: parsed.data.violationId,
        status: violation.status,
        archivedAt: null,
        examination: {
          academicYear: { isActive: true },
          status: { not: "ARCHIVED" },
        },
        student: { classId: access.classId },
      },
      data: {
        status: parsed.data.decision,
        resolvedAt: now,
        resolvedById: access.session.id,
        activeLockKey: null,
        adminNote: auditNote,
      },
    });
    if (updated.count === 0) return privateJson({ success: false, message: "Pelanggaran sudah diproses oleh admin atau pengawas lain." }, 409);

    if (parsed.data.decision === "APPROVED") {
      await prisma.examAttempt.updateMany({
        where: { id: violation.attemptId, status: "IN_PROGRESS" },
        data: { lastHeartbeatAt: now },
      });
    }

    return privateJson({
      success: true,
      message: parsed.data.decision === "APPROVED"
        ? isReversal ? "Penolakan dibatalkan. Siswa dapat melanjutkan setelah kembali ke layar ujian." : "Siswa dapat melanjutkan setelah kembali ke layar ujian."
        : "Permintaan melanjutkan ujian ditolak.",
    });
  } catch (error) {
    console.error("[TeacherViolationsPATCH] Gagal menyimpan keputusan:", error);
    return privateJson({ success: false, message: "Keputusan belum dapat disimpan." }, 500);
  }
}
