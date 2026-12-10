import { isDatabaseConfigured, prisma } from "@/lib/prisma";

function getAttemptDeadline(startedAt: Date, durationMinutes: number, examEndAt: Date) {
  const attemptEnd = new Date(startedAt.getTime() + durationMinutes * 60_000);
  return attemptEnd < examEndAt ? attemptEnd : examEndAt;
}

export async function getClassViolationRows(classId: string) {
  if (!isDatabaseConfigured()) return [];
  const rows = await prisma.examViolation.findMany({
    where: {
      archivedAt: null,
      examination: {
        academicYear: { isActive: true },
        status: { not: "ARCHIVED" },
      },
      student: { classId },
    },
    take: 100,
    orderBy: [{ status: "asc" }, { detectedAt: "desc" }],
    select: {
      id: true,
      examinationId: true,
      reason: true,
      status: true,
      detectedAt: true,
      resolvedAt: true,
      resolvedBy: { select: { fullName: true } },
      student: {
        select: {
          nisn: true,
          class: { select: { name: true } },
          user: { select: { fullName: true } },
        },
      },
      examination: {
        select: {
          title: true,
          subject: { select: { name: true } },
          endAt: true,
          durationMinutes: true,
        },
      },
      attempt: {
        select: {
          status: true,
          startedAt: true,
          examination: { select: { durationMinutes: true, endAt: true } },
        },
      },
    },
  });
  const now = new Date();
  return rows.map((row) => ({
    id: row.id,
    examinationId: row.examinationId,
    reason: row.reason,
    status: row.status,
    detectedAt: row.detectedAt.toISOString(),
    resolvedAt: row.resolvedAt?.toISOString() ?? null,
    resolvedByName: row.resolvedBy?.fullName ?? null,
    attemptActive: row.attempt.status === "IN_PROGRESS" && now < getAttemptDeadline(
      row.attempt.startedAt,
      row.attempt.examination.durationMinutes,
      row.attempt.examination.endAt,
    ),
    student: {
      nisn: row.student.nisn,
      className: row.student.class.name,
      fullName: row.student.user.fullName,
    },
    examination: {
      title: row.examination.title,
      subjectName: row.examination.subject.name,
    },
  }));
}
