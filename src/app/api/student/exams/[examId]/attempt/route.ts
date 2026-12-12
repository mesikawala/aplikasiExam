import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { cookies } from "next/headers";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth/session";
import { PASSING_SCORE } from "@/config/grading";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import {
  createExamProofToken,
  EXAM_PROOF_COOKIE_NAME,
  getRequestIntegrityHash,
  isAndroidExamIntegrityRequired,
  verifyExamProofToken,
  verifyPlayIntegrityToken,
} from "@/lib/exam-integrity";

type RouteContext = {
  params: Promise<{ examId: string }>;
};

const answerSchema = z.object({
  action: z.literal("answer"),
  questionId: z.string().min(1),
  selectedOptionId: z.string().min(1),
});

const submitSchema = z.object({ action: z.literal("submit") });
const heartbeatSchema = z.object({ action: z.literal("heartbeat") });

function privateJson(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, private" },
  });
}

function getDeadline(startedAt: Date, durationMinutes: number, examEndAt: Date) {
  return new Date(
    Math.min(startedAt.getTime() + durationMinutes * 60_000, examEndAt.getTime())
  );
}

async function lockAttemptForUpdate(tx: Prisma.TransactionClient, attemptId: string) {
  const rows = await tx.$queryRaw<Array<{ id: string; status: string }>>`
    SELECT "id", "status"
    FROM "ExamAttempt"
    WHERE "id" = ${attemptId}
    FOR UPDATE
  `;
  return rows[0] ?? null;
}

async function finalizeAttemptInTransaction(
  tx: Prisma.TransactionClient,
  attemptId: string,
) {
  const attempt = await tx.examAttempt.findUnique({
    where: { id: attemptId },
    select: {
      id: true,
      studentId: true,
      examinationId: true,
      status: true,
      answers: {
        select: {
          question: { select: { points: true } },
          selectedOption: { select: { isCorrect: true } },
        },
      },
      examination: {
        select: {
          questions: { select: { points: true } },
        },
      },
    },
  });

  if (!attempt) throw new Error("Attempt ujian tidak ditemukan.");
  if (attempt.status !== "IN_PROGRESS") return;

  const maxScore = attempt.examination.questions.reduce(
    (sum, question) => sum + question.points,
    0
  );
  const totalScore = attempt.answers.reduce(
    (sum, answer) =>
      sum + (answer.selectedOption?.isCorrect ? answer.question.points : 0),
    0
  );
  const percentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
  const now = new Date();

  await tx.result.upsert({
    where: { attemptId: attempt.id },
    create: {
      attemptId: attempt.id,
      examinationId: attempt.examinationId,
      studentId: attempt.studentId,
      totalScore,
      maxScore,
      percentage,
      isPassed: percentage >= PASSING_SCORE,
      isPublished: false,
      gradedAt: now,
    },
    update: {
      totalScore,
      maxScore,
      percentage,
      isPassed: percentage >= PASSING_SCORE,
      gradedAt: now,
    },
  });

  await tx.examination.updateMany({
    where: { id: attempt.examinationId },
    data: { resultsExportedAt: null },
  });

  await tx.examAttempt.updateMany({
    where: { id: attempt.id, status: "IN_PROGRESS" },
    data: { status: "GRADED", submittedAt: now, remainingSec: 0 },
  });
}

async function finalizeAttempt(attemptId: string) {
  await prisma.$transaction(async (tx) => {
    const lockedAttempt = await lockAttemptForUpdate(tx, attemptId);
    if (!lockedAttempt || lockedAttempt.status !== "IN_PROGRESS") return;
    await finalizeAttemptInTransaction(tx, attemptId);
  });
}

export async function POST(request: Request, context: RouteContext) {
  const session = await getCurrentSession();
  if (!session) {
    return privateJson({ success: false, message: "Sesi login tidak ditemukan." }, 401);
  }
  if (session.role !== "STUDENT") {
    return privateJson({ success: false, message: "Ruang ujian hanya untuk siswa." }, 403);
  }
  if (!isDatabaseConfigured()) {
    return privateJson({ success: false, message: "Database Supabase belum dikonfigurasi." }, 503);
  }

  const { examId } = await context.params;
  let needsExamProofCookie = false;
  if (isAndroidExamIntegrityRequired()) {
    const cookieStore = await cookies();
    const existingProof = await verifyExamProofToken(
      cookieStore.get(EXAM_PROOF_COOKIE_NAME)?.value,
      session.id,
      examId,
    );
    if (!existingProof) {
      const integrityToken = request.headers.get("x-edutest-integrity-token") ?? "";
      const requestHash = await getRequestIntegrityHash(request);
      if (!await verifyPlayIntegrityToken(integrityToken, requestHash)) {
        return privateJson({
          success: false,
          code: "ANDROID_APP_REQUIRED",
          message: "Verifikasi aplikasi EduTest gagal. Gunakan APK resmi EduTest pada perangkat Android yang didukung.",
        }, 403);
      }
      needsExamProofCookie = true;
    }
  }
  const nativeMultiWindow = request.headers.get("x-edutest-multi-window") === "true";

  try {
    const [student, exam] = await Promise.all([
      prisma.student.findUnique({
        where: { userId: session.id },
        select: {
          id: true,
          classId: true,
          majorId: true,
          class: { select: { gradeLevel: true, majorId: true } },
        },
      }),
      prisma.examination.findUnique({
        where: { id: examId },
        select: {
          id: true,
          title: true,
          status: true,
          classId: true,
          startAt: true,
          endAt: true,
          durationMinutes: true,
          subject: { select: { name: true } },
          teacher: {
            select: { fullName: true, user: { select: { fullName: true } } },
          },
          class: { select: { gradeLevel: true, majorId: true } },
          targetClasses: { select: { class: { select: { gradeLevel: true, majorId: true } } } },
          questions: {
            orderBy: { orderIndex: "asc" },
            select: {
              id: true,
              prompt: true,
              type: true,
              options: {
                orderBy: { label: "asc" },
                select: { id: true, label: true, content: true, isCorrect: true },
              },
            },
          },
        },
      }),
    ]);

    if (!student || !exam || exam.status !== "PUBLISHED") {
      return privateJson({ success: false, message: "Ujian tidak ditemukan atau belum diterbitkan." }, 404);
    }

    const studentMajorId = student.class.majorId ?? student.majorId;
    const isAssigned = exam.targetClasses.length
      ? exam.targetClasses.some((target) =>
          target.class.gradeLevel === student.class.gradeLevel &&
          target.class.majorId === studentMajorId
        )
      : exam.classId === null ||
        exam.classId === student.classId ||
        Boolean(
          exam.class &&
            studentMajorId &&
            exam.class.gradeLevel === student.class.gradeLevel &&
            exam.class.majorId === studentMajorId
        );
    if (!isAssigned) {
      return privateJson({ success: false, message: "Ujian ini tidak ditujukan untuk kelasmu." }, 403);
    }
    if (exam.questions.length === 0 || exam.questions.some((question) => question.type !== "MULTIPLE_CHOICE")) {
      return privateJson({ success: false, message: "Format soal ujian ini belum didukung di ruang ujian." }, 422);
    }
    if (exam.questions.some((question) => question.options.filter((option) => option.isCorrect).length !== 1)) {
      return privateJson({ success: false, message: "Ada soal yang belum memiliki satu kunci jawaban. Hubungi guru atau admin." }, 422);
    }

    let attempt = await prisma.examAttempt.findUnique({
      where: { examinationId_studentId: { examinationId: exam.id, studentId: student.id } },
    });

    const now = new Date();
    if (!attempt) {
      if (now < exam.startAt) {
        return privateJson({ success: false, message: "Ujian belum dimulai. Periksa jadwalnya." }, 409);
      }
      if (now >= exam.endAt) {
        return privateJson({ success: false, message: "Waktu ujian sudah berakhir." }, 409);
      }

      try {
        attempt = await prisma.examAttempt.create({
          data: { examinationId: exam.id, studentId: student.id, startedAt: now },
        });
      } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") {
          throw error;
        }
        attempt = await prisma.examAttempt.findUnique({
          where: { examinationId_studentId: { examinationId: exam.id, studentId: student.id } },
        });
        if (!attempt) throw error;
      }
    }

    const deadlineAt = getDeadline(attempt.startedAt, exam.durationMinutes, exam.endAt);
    if (attempt.status === "IN_PROGRESS" && now >= deadlineAt) {
      await finalizeAttempt(attempt.id);
    }

    const currentAttempt = await prisma.examAttempt.findUnique({
      where: { id: attempt.id },
      select: { id: true, status: true, startedAt: true, lastHeartbeatAt: true },
    });
    if (!currentAttempt) throw new Error("Attempt ujian tidak dapat dimuat.");
    if (currentAttempt.status === "IN_PROGRESS") {
      const latestViolation = await prisma.examViolation.findFirst({
        where: { attemptId: currentAttempt.id },
        orderBy: { detectedAt: "desc" },
        select: { id: true, status: true, reason: true },
      });

      if (latestViolation?.status === "REJECTED") {
        return privateJson({
          success: false,
          code: "VIOLATION_REJECTED",
          message: "Permintaan melanjutkan ujian ditolak. Hubungi admin sekolah.",
        }, 403);
      }

      let pendingViolation = await prisma.examViolation.findFirst({
        where: { attemptId: currentAttempt.id, status: "PENDING" },
        select: { id: true, reason: true },
      });

      const heartbeatExpired = now.getTime() - currentAttempt.lastHeartbeatAt.getTime() >= 75_000;
      if ((nativeMultiWindow || heartbeatExpired) && !pendingViolation) {
        try {
          pendingViolation = await prisma.examViolation.create({
            data: {
              attemptId: currentAttempt.id,
              studentId: student.id,
              examinationId: exam.id,
              reason: nativeMultiWindow ? "SPLIT_SCREEN" : "HEARTBEAT_TIMEOUT",
              activeLockKey: currentAttempt.id,
            },
            select: { id: true, reason: true },
          });
        } catch (error) {
          if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") {
            throw error;
          }
          pendingViolation = await prisma.examViolation.findFirst({
            where: { attemptId: currentAttempt.id, status: "PENDING" },
            select: { id: true, reason: true },
          });
        }
      }

      if (pendingViolation) {
        return privateJson({
          success: false,
          code: "VIOLATION_PENDING",
          violationId: pendingViolation.id,
          reason: pendingViolation.reason,
          message: "Ujian dikunci sementara. Kembali ke layar penuh dan minta persetujuan admin untuk melanjutkan.",
        }, 423);
      }
    }

    const savedAttempt = await prisma.examAttempt.findUnique({
      where: { id: attempt.id },
      select: {
        id: true,
        status: true,
        startedAt: true,
        submittedAt: true,
        answers: { select: { questionId: true, selectedOptionId: true } },
        result: { select: { isPublished: true, totalScore: true, maxScore: true, percentage: true } },
      },
    });
    if (!savedAttempt) throw new Error("Attempt ujian tidak dapat dimuat.");

    const finalDeadline = getDeadline(savedAttempt.startedAt, exam.durationMinutes, exam.endAt);
    const responseNow = new Date();
    const response = privateJson({
      success: true,
      exam: {
        id: exam.id,
        title: exam.title,
        subjectName: exam.subject.name,
        teacherName: exam.teacher.fullName ?? exam.teacher.user?.fullName ?? "Guru",
        durationMinutes: exam.durationMinutes,
        questions: exam.questions.map((question) => ({
          id: question.id,
          prompt: question.prompt,
        options: question.options.map(({ id, label, content }) => ({ id, label, content })),
        })),
      },
      attempt: {
        id: savedAttempt.id,
        status: savedAttempt.status,
        startedAt: savedAttempt.startedAt.toISOString(),
        submittedAt: savedAttempt.submittedAt?.toISOString() ?? null,
        deadlineAt: finalDeadline.toISOString(),
        remainingSeconds: Math.max(0, Math.ceil((finalDeadline.getTime() - responseNow.getTime()) / 1000)),
        result:
          savedAttempt.result?.isPublished
            ? {
                totalScore: savedAttempt.result.totalScore,
                maxScore: savedAttempt.result.maxScore,
                percentage: savedAttempt.result.percentage,
              }
            : null,
      },
      answers: savedAttempt.answers,
    });
    if (needsExamProofCookie) {
      const proofToken = await createExamProofToken(session.id, examId, finalDeadline);
      const proofCookiePath = `/api/student/exams/${encodeURIComponent(examId)}/attempt`;
      response.cookies.set(EXAM_PROOF_COOKIE_NAME, proofToken, {
        httpOnly: true,
        sameSite: "strict",
        secure: new URL(request.url).protocol === "https:",
        path: proofCookiePath,
        maxAge: Math.max(1, Math.ceil((finalDeadline.getTime() - Date.now()) / 1000)),
      });
    }
    return response;
  } catch (error) {
    console.error("[StudentExamAttemptPOST] Gagal membuka ruang ujian:", error);
    return privateJson({ success: false, message: "Ruang ujian belum dapat dibuka. Coba muat ulang." }, 500);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const session = await getCurrentSession();
  if (!session) {
    return privateJson({ success: false, message: "Sesi login tidak ditemukan." }, 401);
  }
  if (session.role !== "STUDENT") {
    return privateJson({ success: false, message: "Hanya siswa yang dapat mengirim jawaban." }, 403);
  }
  if (!isDatabaseConfigured()) {
    return privateJson({ success: false, message: "Database Supabase belum dikonfigurasi." }, 503);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return privateJson({ success: false, message: "Data jawaban tidak valid." }, 400);
  }

  const answerAction = answerSchema.safeParse(body);
  const submitAction = submitSchema.safeParse(body);
  const heartbeatAction = heartbeatSchema.safeParse(body);
  if (!answerAction.success && !submitAction.success && !heartbeatAction.success) {
    return privateJson({ success: false, message: "Aksi atau jawaban tidak valid." }, 400);
  }

  const { examId } = await context.params;
  if (isAndroidExamIntegrityRequired()) {
    const cookieStore = await cookies();
    const validProof = await verifyExamProofToken(
      cookieStore.get(EXAM_PROOF_COOKIE_NAME)?.value,
      session.id,
      examId,
    );
    if (!validProof) {
      return privateJson({
        success: false,
        code: "ANDROID_APP_REQUIRED",
        message: "Buka ruang ujian dari APK resmi EduTest untuk memverifikasi aplikasi ini.",
      }, 403);
    }
  }

  try {
    const student = await prisma.student.findUnique({
      where: { userId: session.id },
      select: { id: true },
    });
    if (!student) {
      return privateJson({ success: false, message: "Data siswa tidak ditemukan." }, 404);
    }

    const attempt = await prisma.examAttempt.findUnique({
      where: { examinationId_studentId: { examinationId: examId, studentId: student.id } },
      include: { examination: { select: { endAt: true, durationMinutes: true } } },
    });
    if (!attempt) {
      return privateJson({ success: false, message: "Mulai ujian dari daftar ujian terlebih dahulu." }, 404);
    }

    const deadlineAt = getDeadline(
      attempt.startedAt,
      attempt.examination.durationMinutes,
      attempt.examination.endAt
    );
    if (attempt.status === "IN_PROGRESS" && new Date() >= deadlineAt) {
      await finalizeAttempt(attempt.id);
      return privateJson({ success: false, submitted: true, message: "Waktu habis. Jawaban yang sudah tersimpan telah dikumpulkan." }, 409);
    }

    const latestViolation = await prisma.examViolation.findFirst({
      where: { attemptId: attempt.id },
      orderBy: { detectedAt: "desc" },
      select: { id: true, status: true, reason: true },
    });
    if (latestViolation?.status === "PENDING") {
      return privateJson({
        success: false,
        code: "VIOLATION_PENDING",
        violationId: latestViolation.id,
        reason: latestViolation.reason,
        message: "Ujian dikunci sementara. Minta persetujuan admin untuk melanjutkan.",
      }, 423);
    }
    if (latestViolation?.status === "REJECTED") {
      return privateJson({ success: false, code: "VIOLATION_REJECTED", message: "Permintaan melanjutkan ujian ditolak. Hubungi admin sekolah." }, 403);
    }
    if (attempt.status !== "IN_PROGRESS") {
      return privateJson({ success: false, message: "Jawaban ujian sudah dikumpulkan." }, 409);
    }

    if (heartbeatAction.success) {
      await prisma.examAttempt.updateMany({
        where: { id: attempt.id, status: "IN_PROGRESS" },
        data: { lastHeartbeatAt: new Date() },
      });
      return privateJson({ success: true, heartbeat: true });
    }
    if (submitAction.success) {
      await finalizeAttempt(attempt.id);
      return privateJson({ success: true, submitted: true, message: "Jawaban ujian berhasil dikumpulkan." });
    }

    if (!answerAction.success) {
      return privateJson({ success: false, message: "Pilihan jawaban tidak valid." }, 400);
    }

    if (new Date() >= deadlineAt) {
      await finalizeAttempt(attempt.id);
      return privateJson({ success: false, submitted: true, message: "Waktu habis. Jawaban yang sudah tersimpan telah dikumpulkan." }, 409);
    }

    const answer = answerAction.data;
    const [question, option] = await Promise.all([
      prisma.question.findFirst({
        where: { id: answer.questionId, examinationId: examId, type: "MULTIPLE_CHOICE" },
        select: { id: true },
      }),
      prisma.option.findFirst({
        where: { id: answer.selectedOptionId, questionId: answer.questionId },
        select: { id: true },
      }),
    ]);
    if (!question || !option) {
      return privateJson({ success: false, message: "Pilihan jawaban tidak sesuai dengan soal." }, 400);
    }

    const saveOutcome = await prisma.$transaction(async (tx) => {
      const lockedAttempt = await lockAttemptForUpdate(tx, attempt.id);
      if (!lockedAttempt || lockedAttempt.status !== "IN_PROGRESS") return "submitted" as const;

      const currentAttempt = await tx.examAttempt.findUnique({
        where: { id: attempt.id },
        select: {
          status: true,
          startedAt: true,
          examination: { select: { durationMinutes: true, endAt: true } },
        },
      });
      if (!currentAttempt || currentAttempt.status !== "IN_PROGRESS") return "submitted" as const;

      const currentDeadline = getDeadline(
        currentAttempt.startedAt,
        currentAttempt.examination.durationMinutes,
        currentAttempt.examination.endAt,
      );
      if (new Date() >= currentDeadline) {
        await finalizeAttemptInTransaction(tx, attempt.id);
        return "expired" as const;
      }

      await tx.studentAnswer.upsert({
        where: { attemptId_questionId: { attemptId: attempt.id, questionId: question.id } },
        create: {
          attemptId: attempt.id,
          questionId: question.id,
          selectedOptionId: option.id,
        },
        update: {
          selectedOptionId: option.id,
          isCorrect: null,
          pointsEarned: null,
        },
      });
      return "saved" as const;
    });

    if (saveOutcome === "expired") {
      return privateJson({ success: false, submitted: true, message: "Waktu habis. Jawaban yang sudah tersimpan telah dikumpulkan." }, 409);
    }
    if (saveOutcome === "submitted") {
      return privateJson({ success: false, message: "Jawaban ujian sudah dikumpulkan." }, 409);
    }

    return privateJson({ success: true, saved: true });
  } catch (error) {
    console.error("[StudentExamAttemptPATCH] Gagal menyimpan jawaban:", error);
    return privateJson({ success: false, message: "Jawaban belum tersimpan. Periksa koneksi lalu coba lagi." }, 500);
  }
}
