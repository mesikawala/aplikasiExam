import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth/session";
import { PASSING_SCORE } from "@/config/grading";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("correct"), attemptId: z.string().min(1), answerId: z.string().min(1), isCorrect: z.boolean() }),
  z.object({ action: z.literal("publish"), attemptId: z.string().min(1) }),
]);

function privateJson(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store, private" } });
}

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) return privateJson({ success: false, message: "Sesi login tidak ditemukan." }, 401);
  if (session.role !== "ADMIN" && session.role !== "TEACHER") {
    return privateJson({ success: false, message: "Hanya admin atau guru yang dapat mengelola hasil ujian." }, 403);
  }
  if (!isDatabaseConfigured()) {
    return privateJson({ success: false, message: "Database Supabase belum dikonfigurasi." }, 503);
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return privateJson({ success: false, message: "Data koreksi tidak valid." }, 400);
  }
  const parsed = actionSchema.safeParse(rawBody);
  if (!parsed.success) return privateJson({ success: false, message: "Data koreksi tidak valid." }, 400);

  try {
    const { attemptId } = parsed.data;
    const attempt = await prisma.examAttempt.findUnique({
      where: { id: attemptId },
      select: {
        id: true,
        status: true,
        examinationId: true,
        studentId: true,
        resultsClearedAt: true,
        examination: { select: { subjectId: true } },
      },
    });
    if (!attempt) return privateJson({ success: false, message: "Hasil ujian tidak ditemukan." }, 404);
    if (attempt.resultsClearedAt) {
      return privateJson({ success: false, message: "Hasil ujian ini sudah dihapus." }, 410);
    }

    if (session.role === "TEACHER") {
      const teacher = await prisma.teacher.findUnique({ where: { userId: session.id }, select: { id: true } });
      if (!teacher) {
        return privateJson({ success: false, message: "Profil guru tidak ditemukan." }, 403);
      }
      const subjectAssignment = await prisma.teacherSubject.findUnique({
        where: {
          teacherId_subjectId: {
            teacherId: teacher.id,
            subjectId: attempt.examination.subjectId,
          },
        },
        select: { id: true },
      });
      if (!subjectAssignment) {
        return privateJson({ success: false, message: "Guru hanya dapat mengelola hasil dari mata pelajaran yang ditugaskan kepadanya." }, 403);
      }
    }

    if (attempt.status === "IN_PROGRESS") {
      return privateJson({ success: false, message: "Siswa masih mengerjakan ujian ini." }, 409);
    }

    if (parsed.data.action === "publish") {
      const result = await prisma.result.findUnique({ where: { attemptId }, select: { id: true } });
      if (!result) return privateJson({ success: false, message: "Nilai belum tersedia untuk diumumkan." }, 409);
      await prisma.result.update({ where: { id: result.id }, data: { isPublished: true } });
      await prisma.examination.updateMany({
        where: { id: attempt.examinationId },
        data: { resultsExportedAt: null },
      });
      return privateJson({ success: true, message: "Nilai sudah diumumkan kepada siswa." });
    }

    const answer = await prisma.studentAnswer.findFirst({
      where: { id: parsed.data.answerId, attemptId },
      select: {
        id: true,
        selectedOptionId: true,
        question: { select: { type: true, points: true } },
      },
    });
    if (!answer) return privateJson({ success: false, message: "Jawaban siswa tidak ditemukan." }, 404);
    if (answer.question.type !== "MULTIPLE_CHOICE") {
      return privateJson({ success: false, message: "Koreksi manual saat ini hanya tersedia untuk pilihan ganda." }, 422);
    }
    if (!answer.selectedOptionId) {
      return privateJson({ success: false, message: "Jawaban kosong tidak bisa ditandai benar." }, 422);
    }

    await prisma.studentAnswer.update({
      where: { id: answer.id },
      data: {
        isCorrect: parsed.data.isCorrect,
        pointsEarned: parsed.data.isCorrect ? answer.question.points : 0,
        gradedByTeacher: true,
      },
    });

    const answers = await prisma.studentAnswer.findMany({
      where: { attemptId },
      select: {
        isCorrect: true,
        pointsEarned: true,
        selectedOption: { select: { isCorrect: true } },
        question: { select: { points: true } },
      },
    });
    const questions = await prisma.question.findMany({
      where: { examinationId: attempt.examinationId },
      select: { points: true },
    });
    const maxScore = questions.reduce((sum, question) => sum + question.points, 0);
    const totalScore = answers.reduce((sum, item) => {
      const correct = item.isCorrect ?? item.selectedOption?.isCorrect ?? false;
      const points = item.pointsEarned ?? (correct ? item.question.points : 0);
      return sum + points;
    }, 0);
    const percentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;

    await prisma.result.upsert({
      where: { attemptId },
      create: {
        attemptId,
        examinationId: attempt.examinationId,
        studentId: attempt.studentId,
        totalScore,
        maxScore,
        percentage,
        isPassed: percentage >= PASSING_SCORE,
        isPublished: false,
        gradedAt: new Date(),
      },
      update: {
        totalScore,
        maxScore,
        percentage,
        isPassed: percentage >= PASSING_SCORE,
        isPublished: false,
        gradedAt: new Date(),
      },
    });
    await prisma.examination.updateMany({
      where: { id: attempt.examinationId },
      data: { resultsExportedAt: null },
    });

    return privateJson({ success: true, message: "Koreksi tersimpan. Nilai siswa disembunyikan sampai diumumkan kembali." });
  } catch (error) {
    console.error("[ExamResultsPATCH] Gagal menyimpan hasil:", error);
    return privateJson({ success: false, message: "Perubahan belum tersimpan. Coba lagi." }, 500);
  }
}

export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session) return privateJson({ success: false, message: "Sesi login tidak ditemukan." }, 401);
  if (session.role !== "ADMIN" && session.role !== "TEACHER") {
    return privateJson({ success: false, message: "Hanya admin atau guru yang dapat memeriksa hasil ujian." }, 403);
  }
  if (!isDatabaseConfigured()) {
    return privateJson({ success: false, message: "Database Supabase belum dikonfigurasi." }, 503);
  }

  const parsedAttemptId = z.string().min(1).max(128).safeParse(new URL(request.url).searchParams.get("attemptId"));
  if (!parsedAttemptId.success) return privateJson({ success: false, message: "Hasil ujian tidak ditemukan." }, 400);

  try {
    const attempt = await prisma.examAttempt.findFirst({
      where: {
        id: parsedAttemptId.data,
        status: { in: ["SUBMITTED", "GRADED"] },
        resultsClearedAt: null,
        ...(session.role === "TEACHER"
          ? {
              examination: {
                subject: {
                  teachers: {
                    some: {
                      teacher: { is: { userId: session.id } },
                    },
                  },
                },
              },
            }
          : {}),
      },
      select: {
        examination: {
          select: {
            questions: {
              orderBy: { orderIndex: "asc" },
              select: {
                id: true,
                prompt: true,
                type: true,
                points: true,
                options: { orderBy: { label: "asc" }, select: { id: true, label: true, content: true, isCorrect: true } },
              },
            },
          },
        },
        answers: {
          select: { id: true, questionId: true, selectedOptionId: true, isCorrect: true, pointsEarned: true, gradedByTeacher: true },
        },
      },
    });

    if (!attempt) return privateJson({ success: false, message: "Hasil ujian tidak ditemukan atau Anda tidak memiliki akses." }, 404);
    return privateJson({ success: true, questions: attempt.examination.questions, answers: attempt.answers });
  } catch (error) {
    console.error("[ExamResultsGET] Gagal memuat detail koreksi:", error);
    return privateJson({ success: false, message: "Detail jawaban belum dapat dimuat. Coba lagi." }, 500);
  }
}
