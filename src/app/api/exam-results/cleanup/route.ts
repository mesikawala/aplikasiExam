import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

function privateJson(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, private" },
  });
}

export async function DELETE(request: Request) {
  const session = await getCurrentSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "TEACHER")) {
    return privateJson({ success: false, message: "Hanya admin atau guru yang dapat menghapus hasil ujian." }, 403);
  }
  if (!isDatabaseConfigured()) {
    return privateJson({ success: false, message: "Database belum dikonfigurasi." }, 503);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return privateJson({ success: false, message: "Data ujian tidak valid." }, 400);
  }
  const examId =
    body && typeof body === "object" && "examId" in body && typeof body.examId === "string"
      ? body.examId.trim()
      : "";
  if (!examId) {
    return privateJson({ success: false, message: "Pilih ujian yang hasilnya ingin dihapus." }, 400);
  }

  try {
    const teacher = session.role === "TEACHER"
      ? await prisma.teacher.findUnique({
          where: { userId: session.id },
          select: { subjects: { select: { subjectId: true } } },
        })
      : null;
    if (session.role === "TEACHER" && !teacher) {
      return privateJson({ success: false, message: "Data guru tidak ditemukan." }, 403);
    }

    const exam = await prisma.examination.findFirst({
      where: {
        id: examId,
        status: { in: ["PUBLISHED", "ARCHIVED"] },
        ...(teacher
          ? { subjectId: { in: teacher.subjects.map(({ subjectId }) => subjectId) } }
          : {}),
      },
      select: { startAt: true, resultsExportedAt: true },
    });
    if (!exam) {
      return privateJson({ success: false, message: "Ujian tidak ditemukan atau bukan mapel yang dapat diakses." }, 404);
    }
    if (!exam.resultsExportedAt) {
      return privateJson({ success: false, message: "Unduh hasil Word terlebih dahulu sebelum menghapusnya." }, 409);
    }
    if (exam.startAt.getTime() + 3 * 24 * 60 * 60 * 1000 > Date.now()) {
      return privateJson({ success: false, message: "Hasil baru dapat dihapus setelah 3 hari sejak ujian berlangsung." }, 409);
    }

    const attempts = await prisma.examAttempt.findMany({
      where: {
        examinationId: examId,
        status: { in: ["SUBMITTED", "GRADED"] },
        resultsClearedAt: null,
      },
      select: { id: true },
    });
    if (!attempts.length) {
      return privateJson({ success: false, message: "Tidak ada hasil tersimpan yang dapat dihapus." }, 409);
    }

    const attemptIds = attempts.map(({ id }) => id);
    const clearedAt = new Date();
    await prisma.$transaction([
      prisma.result.deleteMany({ where: { attemptId: { in: attemptIds } } }),
      prisma.studentAnswer.deleteMany({ where: { attemptId: { in: attemptIds } } }),
      prisma.examAttempt.updateMany({
        where: { id: { in: attemptIds }, resultsClearedAt: null },
        data: { resultsClearedAt: clearedAt },
      }),
      prisma.examination.updateMany({
        where: { id: examId },
        data: { resultsExportedAt: null },
      }),
    ]);

    return privateJson({
      success: true,
      message: `Hasil dan jawaban ${attemptIds.length} siswa dihapus. Data ujian dan riwayat pelanggaran tetap tersimpan.`,
      clearedCount: attemptIds.length,
    });
  } catch (error) {
    console.error("[ExamResultsCleanup] Gagal menghapus hasil ujian:", error);
    return privateJson({ success: false, message: "Hasil ujian belum dapat dihapus. Coba lagi." }, 500);
  }
}
