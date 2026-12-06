import { connection } from "next/server";
import { ADMIN_CLASS_GROUPS, matchesClassGroup } from "@/config/classes";
import {
  ADMIN_ACADEMIC_RECORDS,
  ADMIN_STATS,
  STUDENT_EXAMS,
  STUDENT_STATS,
  TEACHER_EXAMS,
  TEACHER_STATS,
} from "@/data/mock-data";
import { decryptSecretText } from "@/lib/auth/crypto";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import type {
  AdminAcademicRecord,
  AdminClassStudentGroup,
  DashboardStatItem,
  StudentExamScheduleItem,
  TeacherExamSummary,
} from "@/types/academic";

export interface AdminDashboardData {
  stats: DashboardStatItem[];
  records: AdminAcademicRecord[];
  source: "supabase" | "demo";
}

export interface TeacherDashboardData {
  stats: DashboardStatItem[];
  exams: TeacherExamSummary[];
  source: "supabase" | "demo";
}

export interface StudentDashboardData {
  stats: DashboardStatItem[];
  exams: StudentExamScheduleItem[];
  source: "supabase" | "demo";
}

function formatExamSchedule(startAt: Date, isFinished = false): string {
  const datePart = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(startAt);

  if (isFinished) {
    return `${datePart} · Selesai`;
  }

  const timePart = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(startAt);

  return `${datePart} · ${timePart} WIB`;
}

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  await connection();

  if (!isDatabaseConfigured()) {
    return {
      stats: ADMIN_STATS,
      records: ADMIN_ACADEMIC_RECORDS,
      source: "demo",
    };
  }

  try {
    const [studentCount, teacherCount, classCount, majorCount, examCount, classes, activeYear] =
      await Promise.all([
        prisma.student.count(),
        prisma.teacher.count(),
        prisma.class.count(),
        prisma.major.count(),
        prisma.examination.count(),
        prisma.class.findMany({
          include: {
            major: true,
            academicYear: true,
            homeroomTeacher: { include: { user: true } },
            _count: { select: { students: true, examinations: true } },
          },
          orderBy: [{ gradeLevel: "desc" }, { name: "asc" }],
        }),
        prisma.academicYear.findFirst({
          where: { isActive: true },
          include: { semesters: { where: { isActive: true } } },
        }),
      ]);

    const activeSemesterLabel =
      activeYear?.semesters[0]?.name ??
      (activeYear ? `Tahun Ajaran ${activeYear.name}` : "Belum ada periode aktif");

    const stats: DashboardStatItem[] = [
      {
        id: "total-students",
        label: "Total Siswa Aktif",
        value: String(studentCount),
        helper: `Tersebar di ${classCount} rombongan belajar`,
        iconName: "users",
      },
      {
        id: "total-teachers",
        label: "Total Guru Pengampu",
        value: String(teacherCount),
        helper: "Terdaftar di Supabase PostgreSQL",
        iconName: "graduation-cap",
      },
      {
        id: "total-classes",
        label: "Kelas & Jurusan",
        value: `${classCount} / ${majorCount}`,
        helper: `${majorCount} kompetensi keahlian`,
        iconName: "building",
      },
      {
        id: "total-exams",
        label: "Ujian Terdaftar",
        value: String(examCount),
        helper: activeSemesterLabel,
        iconName: "clipboard-list",
      },
    ];

    const records: AdminAcademicRecord[] = classes.map((cls) => ({
      id: cls.id,
      className: cls.name,
      major: cls.major?.name ?? "Umum",
      homeroomTeacher: cls.homeroomTeacher?.user.fullName ?? "Belum ditentukan",
      studentCount: cls._count.students,
      activeExams: cls._count.examinations,
      academicYear: cls.academicYear.name,
    }));

    return { stats, records, source: "supabase" };
  } catch (error) {
    console.error("[Queries] Gagal memuat dashboard admin dari Supabase:", error);
    return {
      stats: ADMIN_STATS,
      records: ADMIN_ACADEMIC_RECORDS,
      source: "demo",
    };
  }
}

export async function getTeacherDashboardData(
  userId: string
): Promise<TeacherDashboardData> {
  await connection();

  if (!isDatabaseConfigured()) {
    return {
      stats: TEACHER_STATS,
      exams: TEACHER_EXAMS,
      source: "demo",
    };
  }

  try {
    const teacher = await prisma.teacher.findUnique({
      where: { userId },
      include: {
        subjects: { include: { subject: true } },
        examinations: {
          include: {
            subject: true,
            class: true,
            _count: { select: { questions: true } },
          },
          orderBy: { startAt: "asc" },
        },
      },
    });

    if (!teacher) {
      return {
        stats: TEACHER_STATS,
        exams: TEACHER_EXAMS,
        source: "demo",
      };
    }

    const [totalQuestions, mcQuestions, essayQuestions, pendingEssays] =
      await Promise.all([
        prisma.question.count({
          where: { examination: { teacherId: teacher.id } },
        }),
        prisma.question.count({
          where: {
            examination: { teacherId: teacher.id },
            type: "MULTIPLE_CHOICE",
          },
        }),
        prisma.question.count({
          where: {
            examination: { teacherId: teacher.id },
            type: "ESSAY",
          },
        }),
        prisma.studentAnswer.count({
          where: {
            question: {
              examination: { teacherId: teacher.id },
              type: "ESSAY",
            },
            gradedByTeacher: false,
          },
        }),
      ]);

    const subjectNames = teacher.subjects.map((s) => s.subject.name);
    const publishedCount = teacher.examinations.filter(
      (e) => e.status === "PUBLISHED"
    ).length;

    const stats: DashboardStatItem[] = [
      {
        id: "teacher-subjects",
        label: "Mata Pelajaran Diampu",
        value: String(teacher.subjects.length),
        helper:
          subjectNames.length > 0
            ? subjectNames.join(" & ")
            : "Belum ada mapel ditetapkan",
        iconName: "book-open",
      },
      {
        id: "teacher-questions",
        label: "Koleksi Soal Tersimpan",
        value: String(totalQuestions),
        helper: `${mcQuestions} Pilihan Ganda · ${essayQuestions} Essay`,
        iconName: "file-text",
      },
      {
        id: "teacher-active-exams",
        label: "Ujian Terpublikasi",
        value: String(publishedCount),
        helper: `Dari total ${teacher.examinations.length} ujian dibuat`,
        iconName: "clipboard-list",
      },
      {
        id: "teacher-pending-review",
        label: "Menunggu Koreksi Essay",
        value: String(pendingEssays),
        helper: "Lembar jawaban siswa terbaru",
        iconName: "check-circle",
      },
    ];

    const exams: TeacherExamSummary[] = teacher.examinations.map((exam) => ({
      id: exam.id,
      title: exam.title,
      subjectName: exam.subject.name,
      className: exam.class?.name ?? "Semua Kelas",
      type: exam.type,
      questionCount: exam._count.questions,
      durationMinutes: exam.durationMinutes,
      scheduleLabel: formatExamSchedule(exam.startAt),
      status: exam.status,
    }));

    return { stats, exams, source: "supabase" };
  } catch (error) {
    console.error("[Queries] Gagal memuat dashboard guru dari Supabase:", error);
    return {
      stats: TEACHER_STATS,
      exams: TEACHER_EXAMS,
      source: "demo",
    };
  }
}

export async function getStudentDashboardData(
  userId: string
): Promise<StudentDashboardData> {
  await connection();

  if (!isDatabaseConfigured()) {
    return {
      stats: STUDENT_STATS,
      exams: STUDENT_EXAMS,
      source: "demo",
    };
  }

  try {
    const student = await prisma.student.findUnique({
      where: { userId },
      include: {
        class: true,
        examAttempts: {
          include: { result: true },
        },
      },
    });

    if (!student) {
      return {
        stats: STUDENT_STATS,
        exams: STUDENT_EXAMS,
        source: "demo",
      };
    }

    const [examinations, subjectCount] = await Promise.all([
      prisma.examination.findMany({
        where: {
          status: "PUBLISHED",
          OR: [{ classId: student.classId }, { classId: null }],
        },
        include: {
          subject: true,
          teacher: { include: { user: true } },
        },
        orderBy: { startAt: "asc" },
      }),
      prisma.subject.count({ where: { isActive: true } }),
    ]);

    const now = new Date();
    const attemptByExamId = new Map(
      student.examAttempts.map((attempt) => [attempt.examinationId, attempt])
    );

    const exams: StudentExamScheduleItem[] = examinations.map((exam) => {
      const attempt = attemptByExamId.get(exam.id);
      const isFinished =
        attempt?.status === "SUBMITTED" || attempt?.status === "GRADED";
      const isAvailable =
        !isFinished && now >= exam.startAt && now <= exam.endAt;

      const state: StudentExamScheduleItem["state"] = isFinished
        ? "Selesai"
        : isAvailable
          ? "Tersedia"
          : "Terjadwal";

      const publishedScore =
        attempt?.result && attempt.result.isPublished
          ? Math.round(attempt.result.totalScore * 10) / 10
          : null;

      return {
        id: exam.id,
        title: exam.title,
        subjectName: exam.subject.name,
        teacherName: exam.teacher.user.fullName,
        type: exam.type,
        durationMinutes: exam.durationMinutes,
        scheduleLabel: formatExamSchedule(exam.startAt, isFinished),
        state,
        publishedScore,
      };
    });

    const completedCount = exams.filter((e) => e.state === "Selesai").length;
    const upcomingCount = exams.length - completedCount;
    const publishedScores = exams
      .map((e) => e.publishedScore)
      .filter((score): score is number => score !== null);

    const avgScore =
      publishedScores.length > 0
        ? (
            publishedScores.reduce((sum, score) => sum + score, 0) /
            publishedScores.length
          )
            .toFixed(1)
            .replace(".", ",")
        : "-";

    const stats: DashboardStatItem[] = [
      {
        id: "student-upcoming",
        label: "Ujian Mendatang",
        value: String(upcomingCount),
        helper: "Jadwal aktif & mendatang",
        iconName: "clock",
      },
      {
        id: "student-completed",
        label: "Ujian Selesai",
        value: String(completedCount),
        helper: "Sudah dikumpulkan",
        iconName: "check-circle",
      },
      {
        id: "student-subjects",
        label: "Mata Pelajaran Aktif",
        value: String(subjectCount),
        helper: `Kelas ${student.class.name}`,
        iconName: "book-open",
      },
      {
        id: "student-average",
        label: "Rata-rata Nilai",
        value: avgScore,
        helper: "Dari hasil yang dipublikasikan",
        iconName: "award",
      },
    ];

    return { stats, exams, source: "supabase" };
  } catch (error) {
    console.error("[Queries] Gagal memuat dashboard siswa dari Supabase:", error);
    return {
      stats: STUDENT_STATS,
      exams: STUDENT_EXAMS,
      source: "demo",
    };
  }
}

export async function getAdminStudentsByClass(): Promise<
  AdminClassStudentGroup[]
> {
  await connection();

  const emptyGroups: AdminClassStudentGroup[] = ADMIN_CLASS_GROUPS.map(
    (group) => ({
      id: `${group.grade}-${group.code}`,
      grade: group.grade,
      majorCode: group.code,
      className: `${group.grade} ${group.code}`,
      major: group.major,
      activeToken: null,
      tokenExpiresAt: null,
      students: [],
    })
  );

  if (!isDatabaseConfigured()) {
    return emptyGroups;
  }

  try {
    const [students, classes] = await Promise.all([
      prisma.student.findMany({
        include: {
          user: true,
          class: {
            include: { major: true },
          },
          major: true,
        },
        orderBy: {
          user: { fullName: "asc" },
        },
      }),
      prisma.class.findMany({
        include: {
          major: true,
          academicYear: true,
        },
        orderBy: {
          updatedAt: "desc",
        },
      }),
    ]);

    const nowMs = Date.now();

    return ADMIN_CLASS_GROUPS.map((group) => {
      const matched = students.filter((student) =>
        matchesClassGroup(
          student.class.name,
          student.major?.name ?? student.class.major?.name,
          group
        )
      );

      const matchedClass = classes.find((cls) =>
        matchesClassGroup(cls.name, cls.major?.name, group)
      );

      const isTokenValid =
        Boolean(matchedClass?.examTokenEncrypted) &&
        Boolean(matchedClass?.examTokenExpiresAt) &&
        (matchedClass?.examTokenExpiresAt?.getTime() ?? 0) > nowMs;

      const activeToken = isTokenValid
        ? decryptSecretText(matchedClass?.examTokenEncrypted)
        : null;

      return {
        id: `${group.grade}-${group.code}`,
        grade: group.grade,
        majorCode: group.code,
        className: `${group.grade} ${group.code}`,
        major: group.major,
        activeToken,
        tokenExpiresAt:
          isTokenValid && matchedClass?.examTokenExpiresAt
            ? matchedClass.examTokenExpiresAt.toISOString()
            : null,
        students: matched.map((student) => ({
          id: student.id,
          fullName: student.user.fullName,
          nisn: student.nisn ?? student.nis,
          seatNumber: student.seatNumber ?? "-",
          isActive: student.user.isActive,
        })),
      };
    });
  } catch (error) {
    console.error("[Queries] Gagal memuat tabel siswa dari Supabase:", error);
    return emptyGroups;
  }
}

