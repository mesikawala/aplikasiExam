import { connection } from "next/server";
import { Prisma } from "@prisma/client";
import { PASSING_SCORE } from "@/config/grading";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import type { UserRole } from "@/types/auth";
import type { ExamResultsDashboardData, StudentResultsPageData } from "@/types/exam-results";

const PAGE_SIZE = 20;
const EXAM_LIST_PAGE_SIZE = 18;

function getExamTargetClassName(exam: {
  class?: { name: string } | null;
  targetClasses?: Array<{ class: { name: string } }>;
}) {
  const names = exam.targetClasses?.map(({ class: targetClass }) => targetClass.name) ?? [];
  if (names.length) return [...new Set(names)].join(", ");
  return exam.class?.name ?? "Semua kelas";
}

export async function getExamResultsDashboard(
  role: Extract<UserRole, "ADMIN" | "TEACHER">,
  userId: string,
  requestedSubjectId?: string,
  requestedExamId?: string,
  requestedPage = 1,
  requestedExamListPage = 1
): Promise<ExamResultsDashboardData> {
  await connection();
  if (!isDatabaseConfigured()) {
    return { source: "error", subjects: [], selectedSubjectId: null, exams: [], examListPage: 1, examListPageCount: 1, examListTotalCount: 0, selectedExam: null, attempts: [], page: 1, pageCount: 1, totalCount: 0, publishedCount: 0 };
  }

  try {
    const teacher = role === "TEACHER"
      ? await prisma.teacher.findUnique({
          where: { userId },
          select: {
            id: true,
            subjects: { select: { subjectId: true, subject: { select: { id: true, name: true } } } },
          },
        })
      : null;
    if (role === "TEACHER" && !teacher) {
      return { source: "error", subjects: [], selectedSubjectId: null, exams: [], examListPage: 1, examListPageCount: 1, examListTotalCount: 0, selectedExam: null, attempts: [], page: 1, pageCount: 1, totalCount: 0, publishedCount: 0 };
    }

    const subjects = role === "TEACHER"
      ? (teacher?.subjects ?? []).map(({ subject }) => subject)
      : await prisma.subject.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } });
    const examWhere: Prisma.ExaminationWhereInput = {
      status: { in: ["PUBLISHED", "ARCHIVED"] },
      ...(teacher
        ? { subjectId: { in: teacher.subjects.map((assignment) => assignment.subjectId) } }
        : {}),
    };
    subjects.sort((a, b) => a.name.localeCompare(b.name, "id"));
    const selectedSubjectId = subjects.some((subject) => subject.id === requestedSubjectId)
      ? requestedSubjectId!
      : subjects[0]?.id ?? null;

    if (!selectedSubjectId) {
      return { source: "supabase", subjects, selectedSubjectId: null, exams: [], examListPage: 1, examListPageCount: 1, examListTotalCount: 0, selectedExam: null, attempts: [], page: 1, pageCount: 1, totalCount: 0, publishedCount: 0 };
    }

    const subjectExamWhere: Prisma.ExaminationWhereInput = { ...examWhere, subjectId: selectedSubjectId };
    const requestedListPage = Math.max(1, Math.floor(requestedExamListPage) || 1);
    const findSubjectExams = (skip: number) => prisma.examination.findMany({
      where: subjectExamWhere,
      orderBy: [
        { class: { gradeLevel: "asc" } },
        { class: { name: "asc" } },
        { startAt: "desc" },
        { createdAt: "desc" },
      ],
      skip,
      take: EXAM_LIST_PAGE_SIZE,
      select: {
        id: true,
        title: true,
        startAt: true,
        subjectId: true,
        subject: { select: { id: true, name: true } },
        class: { select: { name: true, gradeLevel: true } },
        targetClasses: { select: { class: { select: { name: true, gradeLevel: true } } } },
        resultsExportedAt: true,
        _count: { select: { questions: true } },
      },
    });
    const [examListTotalCount, requestedSubjectExams] = await Promise.all([
      prisma.examination.count({ where: subjectExamWhere }),
      findSubjectExams((requestedListPage - 1) * EXAM_LIST_PAGE_SIZE),
    ]);
    const examListPageCount = Math.max(1, Math.ceil(examListTotalCount / EXAM_LIST_PAGE_SIZE));
    const examListPage = Math.min(requestedListPage, examListPageCount);
    const subjectExams = requestedListPage === examListPage
      ? requestedSubjectExams
      : await findSubjectExams((examListPage - 1) * EXAM_LIST_PAGE_SIZE);
    const selected = subjectExams.find((exam) => exam.id === requestedExamId) ?? null;
    const examList = subjectExams.map((exam) => ({
      id: exam.id,
      title: exam.title,
      subjectId: exam.subjectId,
      subjectName: exam.subject.name,
      className: getExamTargetClassName(exam),
      gradeLevel: exam.class?.gradeLevel ?? null,
      startAt: exam.startAt.toISOString(),
      questionCount: exam._count.questions,
      resultsExportedAt: exam.resultsExportedAt?.toISOString() ?? null,
      canDeleteResults: Boolean(
        exam.resultsExportedAt && exam.startAt.getTime() + 3 * 24 * 60 * 60 * 1000 <= Date.now()
      ),
    }));

    if (!selected) {
      return { source: "supabase", subjects, selectedSubjectId, exams: examList, examListPage, examListPageCount, examListTotalCount, selectedExam: null, attempts: [], page: 1, pageCount: 1, totalCount: 0, publishedCount: 0 };
    }

    const requestedAttemptPage = Math.max(1, Math.floor(requestedPage) || 1);
    const findAttempts = (skip: number) => prisma.examAttempt.findMany({
      where: { examinationId: selected.id, status: { in: ["SUBMITTED", "GRADED"] }, resultsClearedAt: null },
      orderBy: [{ submittedAt: "desc" }, { createdAt: "desc" }],
      skip,
      take: PAGE_SIZE,
      select: {
        id: true,
        status: true,
        submittedAt: true,
        student: {
          select: {
            nisn: true,
            seatNumber: true,
            class: { select: { name: true } },
            user: { select: { fullName: true } },
          },
        },
        result: { select: { totalScore: true, maxScore: true, percentage: true, isPassed: true, isPublished: true } },
      },
    });
    const [totalCount, publishedCount, requestedAttempts] = await Promise.all([
      prisma.examAttempt.count({
        where: { examinationId: selected.id, status: { in: ["SUBMITTED", "GRADED"] }, resultsClearedAt: null },
      }),
      prisma.result.count({ where: { examinationId: selected.id, isPublished: true } }),
      findAttempts((requestedAttemptPage - 1) * PAGE_SIZE),
    ]);
    const pageCount = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
    const page = Math.min(requestedAttemptPage, pageCount);
    const attempts = requestedAttemptPage === page
      ? requestedAttempts
      : await findAttempts((page - 1) * PAGE_SIZE);
    const submittedAttempts = attempts.filter(
      (attempt): attempt is typeof attempt & { status: "SUBMITTED" | "GRADED" } =>
        attempt.status === "SUBMITTED" || attempt.status === "GRADED"
    );

    return {
      source: "supabase",
      subjects,
      selectedSubjectId,
      exams: examList,
      examListPage,
      examListPageCount,
      examListTotalCount,
      selectedExam: {
        id: selected.id,
        title: selected.title,
        subjectId: selected.subjectId,
        subjectName: selected.subject.name,
        className: getExamTargetClassName(selected),
        gradeLevel: selected.class?.gradeLevel ?? null,
        startAt: selected.startAt.toISOString(),
        questionCount: selected._count.questions,
        resultsExportedAt: selected.resultsExportedAt?.toISOString() ?? null,
        canDeleteResults: Boolean(
          selected.resultsExportedAt && selected.startAt.getTime() + 3 * 24 * 60 * 60 * 1000 <= Date.now()
        ),
      },
      attempts: submittedAttempts.map((attempt) => ({
        id: attempt.id,
        status: attempt.status,
        submittedAt: attempt.submittedAt?.toISOString() ?? null,
        student: {
          name: attempt.student.user.fullName,
          nisn: attempt.student.nisn,
          seatNumber: attempt.student.seatNumber,
          className: attempt.student.class.name,
        },
        result: attempt.result,
      })),
      page,
      pageCount,
      totalCount,
      publishedCount,
    };
  } catch (error) {
    console.error("[ExamResults] Gagal memuat hasil ujian:", error);
    return { source: "error", subjects: [], selectedSubjectId: null, exams: [], examListPage: 1, examListPageCount: 1, examListTotalCount: 0, selectedExam: null, attempts: [], page: 1, pageCount: 1, totalCount: 0, publishedCount: 0 };
  }
}

export async function getStudentPublishedResults(
  userId: string,
  requestedPage = 1,
  highlightExamId?: string
): Promise<StudentResultsPageData> {
  await connection();
  if (!isDatabaseConfigured()) return { source: "error", items: [], page: 1, pageCount: 1, totalCount: 0, highlightExamId: highlightExamId ?? null, highlightFound: false };
  try {
    const student = await prisma.student.findUnique({ where: { userId }, select: { id: true } });
    if (!student) return { source: "error", items: [], page: 1, pageCount: 1, totalCount: 0, highlightExamId: highlightExamId ?? null, highlightFound: false };
    const where = { studentId: student.id, isPublished: true };
    const [totalCount, highlightTarget] = await Promise.all([
      prisma.result.count({ where }),
      highlightExamId
        ? prisma.result.findFirst({
            where: { ...where, examinationId: highlightExamId },
            select: { id: true, createdAt: true },
          })
        : Promise.resolve(null),
    ]);
    const pageCount = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
    let page = Math.min(Math.max(1, Math.floor(requestedPage) || 1), pageCount);
    if (highlightTarget) {
      const precedingResults = await prisma.result.count({
        where: {
          ...where,
          OR: [
            { createdAt: { gt: highlightTarget.createdAt } },
            { createdAt: highlightTarget.createdAt, id: { gt: highlightTarget.id } },
          ],
        },
      });
      page = Math.floor(precedingResults / PAGE_SIZE) + 1;
    }
    const results = await prisma.result.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        examinationId: true,
        totalScore: true,
        maxScore: true,
        percentage: true,
        isPassed: true,
        examination: { select: { title: true, subject: { select: { name: true } }, class: { select: { name: true } }, targetClasses: { select: { class: { select: { name: true } } } } } },
        attempt: { select: { submittedAt: true } },
      },
    });
    return {
      source: "supabase",
      items: results.map((result) => ({
        id: result.id,
        examinationId: result.examinationId,
        title: result.examination.title,
        subjectName: result.examination.subject.name,
        className: getExamTargetClassName(result.examination),
        submittedAt: result.attempt.submittedAt?.toISOString() ?? null,
        totalScore: result.totalScore,
        maxScore: result.maxScore,
        percentage: result.percentage,
        isPassed: result.percentage >= PASSING_SCORE,
      })),
      page,
      pageCount,
      totalCount,
      highlightExamId: highlightExamId ?? null,
      highlightFound: Boolean(highlightTarget),
    };
  } catch (error) {
    console.error("[StudentResults] Gagal memuat hasil terpublikasi:", error);
    return { source: "error", items: [], page: 1, pageCount: 1, totalCount: 0, highlightExamId: highlightExamId ?? null, highlightFound: false };
  }
}
