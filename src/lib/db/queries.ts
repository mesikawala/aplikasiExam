import { connection } from "next/server";
import { ADMIN_CLASS_GROUPS, matchesClassGroup } from "@/config/classes";
import { CURRENT_SEMESTER_LABEL } from "@/config/academic-period";
import {
  ADMIN_ACADEMIC_RECORDS,
  ADMIN_STATS,
  STUDENT_EXAMS,
  STUDENT_STATS,
} from "@/data/mock-data";
import { decryptSecretText } from "@/lib/auth/crypto";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import type {
  AdminAcademicRecord,
  AdminExamListData,
  AdminExamListItem,
  AdminClassStudentGroup,
  DashboardStatItem,
  StudentExamScheduleItem,
  TeacherExamSummary,
} from "@/types/academic";

const ADMIN_EXAM_PAGE_SIZE = 10;

function getExamTargetClassName(exam: {
  class?: { name: string } | null;
  targetClasses?: Array<{ class: { name: string } }>;
}) {
  const names = exam.targetClasses?.map(({ class: targetClass }) => targetClass.name) ?? [];
  if (names.length) return [...new Set(names)].join(", ");
  return exam.class?.name ?? "Semua kelas";
}

const ADMIN_EXAM_DEMO_ITEMS: AdminExamListItem[] = [
  {
    id: "demo-matematika",
    title: "Ujian Harian Matematika",
    subjectName: "Matematika",
    className: "X RPL",
    scheduleLabel: "Belum dijadwalkan",
    durationMinutes: 60,
    questionCount: 0,
    attemptCount: 0,
    status: "DRAFT",
    startAt: "",
  },
  {
    id: "demo-bahasa-indonesia",
    title: "Ujian Harian Bahasa Indonesia",
    subjectName: "Bahasa Indonesia",
    className: "X AKL",
    scheduleLabel: "Belum dijadwalkan",
    durationMinutes: 60,
    questionCount: 0,
    attemptCount: 0,
    status: "DRAFT",
    startAt: "",
  },
  {
    id: "demo-bahasa-inggris",
    title: "Ujian Harian Bahasa Inggris",
    subjectName: "Bahasa Inggris",
    className: "XI RPL",
    scheduleLabel: "Belum dijadwalkan",
    durationMinutes: 60,
    questionCount: 0,
    attemptCount: 0,
    status: "DRAFT",
    startAt: "",
  },
  {
    id: "demo-produktif-rpl",
    title: "Ujian Produktif RPL",
    subjectName: "Pemrograman Perangkat Bergerak",
    className: "XII RPL",
    scheduleLabel: "Belum dijadwalkan",
    durationMinutes: 90,
    questionCount: 0,
    attemptCount: 0,
    status: "DRAFT",
    startAt: "",
  },
  {
    id: "demo-dasar-akuntansi",
    title: "Ujian Dasar Akuntansi",
    subjectName: "Dasar-Dasar Akuntansi",
    className: "XII AKL",
    scheduleLabel: "Belum dijadwalkan",
    durationMinutes: 90,
    questionCount: 0,
    attemptCount: 0,
    status: "DRAFT",
    startAt: "",
  },
];

function getAdminExamDemoData(page: number): AdminExamListData {
  const pageCount = Math.max(1, Math.ceil(ADMIN_EXAM_DEMO_ITEMS.length / ADMIN_EXAM_PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const startIndex = (safePage - 1) * ADMIN_EXAM_PAGE_SIZE;

  return {
    items: ADMIN_EXAM_DEMO_ITEMS.slice(startIndex, startIndex + ADMIN_EXAM_PAGE_SIZE),
    editableExams: ADMIN_EXAM_DEMO_ITEMS.filter((exam) => exam.status === "DRAFT").map(({ id, title, subjectName, className, status }) => ({ id, title, subjectName, className, status })),
    totalCount: ADMIN_EXAM_DEMO_ITEMS.length,
    page: safePage,
    pageCount,
    source: "demo",
  };
}

export async function getAdminExamList(page = 1): Promise<AdminExamListData> {
  await connection();

  const safePage = Math.max(1, Math.floor(page) || 1);

  if (!isDatabaseConfigured()) {
    return getAdminExamDemoData(safePage);
  }

  try {
    const activeExamFilter = { status: { not: "ARCHIVED" as const } };
    const [totalCount, editableRows] = await Promise.all([
      prisma.examination.count({ where: activeExamFilter }),
      prisma.examination.findMany({
        where: {
          attempts: { none: {} },
          OR: [
            { status: "DRAFT" },
            { status: "PUBLISHED" },
          ],
        },
        select: {
          id: true,
          title: true,
          status: true,
          subject: { select: { name: true } },
          class: { select: { name: true } },
          targetClasses: { select: { class: { select: { name: true } } } },
        },
        orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
      }),
    ]);
    const pageCount = Math.max(1, Math.ceil(totalCount / ADMIN_EXAM_PAGE_SIZE));
    const currentPage = Math.min(safePage, pageCount);
    const pageExaminations = await prisma.examination.findMany({
      where: activeExamFilter,
      skip: (currentPage - 1) * ADMIN_EXAM_PAGE_SIZE,
      take: ADMIN_EXAM_PAGE_SIZE,
      include: {
        subject: true,
        class: true,
        targetClasses: { include: { class: { select: { name: true } } } },
        _count: { select: { questions: true, attempts: true } },
      },
      orderBy: [{ startAt: "desc" }, { createdAt: "desc" }],
    });

    return {
      items: pageExaminations.map((exam) => ({
        id: exam.id,
        title: exam.title,
        subjectName: exam.subject.name,
        className: getExamTargetClassName(exam),
        scheduleLabel: formatExamSchedule(exam.startAt),
        durationMinutes: exam.durationMinutes,
        questionCount: exam._count.questions,
        attemptCount: exam._count.attempts,
        status: exam.status,
        startAt: exam.startAt.toISOString(),
        endAt: exam.endAt.toISOString(),
      })),
      editableExams: editableRows.map((exam) => ({
        id: exam.id,
        title: exam.title,
        subjectName: exam.subject.name,
        className: getExamTargetClassName(exam),
        status: exam.status,
      })),
      totalCount,
      page: currentPage,
      pageCount,
      source: "supabase",
    };
  } catch (error) {
    console.error("[Queries] Gagal memuat daftar ujian admin:", error);
    return {
      items: [],
      editableExams: [],
      totalCount: 0,
      page: 1,
      pageCount: 1,
      source: "error",
    };
  }
}

export async function getTeacherExamList(
  userId: string,
  page = 1
): Promise<AdminExamListData> {
  await connection();

  if (!isDatabaseConfigured()) {
    return { items: [], editableExams: [], totalCount: 0, page: 1, pageCount: 1, source: "error" };
  }

  try {
    const teacher = await prisma.teacher.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!teacher) {
      return { items: [], editableExams: [], totalCount: 0, page: 1, pageCount: 1, source: "error" };
    }

    const safePage = Math.max(1, Math.floor(page) || 1);
    const where = {
      teacherId: teacher.id,
      status: { not: "ARCHIVED" as const },
    };
    const [totalCount, editableRows] = await Promise.all([
      prisma.examination.count({ where }),
      prisma.examination.findMany({
        where: { teacherId: teacher.id, status: "DRAFT", attempts: { none: {} } },
        select: {
          id: true,
          title: true,
          status: true,
          subject: { select: { name: true } },
          class: { select: { name: true } },
          targetClasses: { select: { class: { select: { name: true } } } },
        },
        orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
      }),
    ]);
    const pageCount = Math.max(1, Math.ceil(totalCount / ADMIN_EXAM_PAGE_SIZE));
    const currentPage = Math.min(safePage, pageCount);
    const examinations = await prisma.examination.findMany({
      where,
      skip: (currentPage - 1) * ADMIN_EXAM_PAGE_SIZE,
      take: ADMIN_EXAM_PAGE_SIZE,
      include: {
        subject: true,
        class: true,
        targetClasses: { include: { class: { select: { name: true } } } },
        _count: { select: { questions: true, attempts: true } },
      },
      orderBy: [{ startAt: "desc" }, { createdAt: "desc" }],
    });

    return {
      items: examinations.map((exam) => ({
        id: exam.id,
        title: exam.title,
        subjectName: exam.subject.name,
        className: getExamTargetClassName(exam),
        scheduleLabel: formatExamSchedule(exam.startAt),
        durationMinutes: exam.durationMinutes,
        questionCount: exam._count.questions,
        attemptCount: exam._count.attempts,
        status: exam.status,
        startAt: exam.startAt.toISOString(),
        endAt: exam.endAt.toISOString(),
      })),
      editableExams: editableRows.map((exam) => ({
        id: exam.id,
        title: exam.title,
        subjectName: exam.subject.name,
        className: getExamTargetClassName(exam),
        status: exam.status,
      })),
      totalCount,
      page: currentPage,
      pageCount,
      source: "supabase",
    };
  } catch (error) {
    console.error("[Queries] Gagal memuat daftar ujian guru:", error);
    return { items: [], editableExams: [], totalCount: 0, page: 1, pageCount: 1, source: "error" };
  }
}

export interface AdminDashboardData {
  stats: DashboardStatItem[];
  records: AdminAcademicRecord[];
  source: "supabase" | "demo";
}

export interface TeacherDashboardData {
  stats: DashboardStatItem[];
  exams: TeacherExamSummary[];
  profile: {
    nuptk: string | null;
    subjectNames: string[];
    homeroomClassNames: string[];
  } | null;
  source: "supabase" | "error";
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
        prisma.academicYear.findFirst({ where: { isActive: true } }),
      ]);

    const activeSemesterLabel = activeYear
      ? `${CURRENT_SEMESTER_LABEL} ${activeYear.name}`
      : CURRENT_SEMESTER_LABEL;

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
      homeroomTeacher:
        cls.homeroomTeacher?.fullName ??
        cls.homeroomTeacher?.user?.fullName ??
        "Belum ditentukan",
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
      stats: [],
      exams: [],
      profile: null,
      source: "error",
    };
  }

  try {
    // Start independent dashboard reads together to avoid serial database round trips.
    const [teacher, totalQuestions, pendingResults] = await Promise.all([
      prisma.teacher.findUnique({
        where: { userId },
        select: {
          id: true,
          nuptk: true,
          subjects: { select: { subject: { select: { name: true } } } },
          homeroomClasses: { select: { name: true } },
          examinations: {
            where: { status: { not: "ARCHIVED" } },
            select: {
              id: true,
              title: true,
              status: true,
              startAt: true,
              endAt: true,
              durationMinutes: true,
              subject: { select: { name: true } },
              class: { select: { name: true } },
              targetClasses: { select: { class: { select: { name: true } } } },
              _count: { select: { questions: true } },
            },
            orderBy: { startAt: "asc" },
          },
        },
      }),
      prisma.question.count({ where: { examination: { teacher: { userId } } } }),
      prisma.result.count({
        where: { examination: { teacher: { userId } }, isPublished: false },
      }),
    ]);

    if (!teacher) {
      return {
        stats: [],
        exams: [],
        profile: null,
        source: "error",
      };
    }

    const subjectNames = teacher.subjects.map((assignment) => assignment.subject.name);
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
        label: "Soal dalam Ujian",
        value: String(totalQuestions),
        helper: "Soal pada semua ujian yang Anda buat",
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
        label: "Hasil Belum Diumumkan",
        value: String(pendingResults),
        helper: "Nilai menunggu pemeriksaan dan publikasi",
        iconName: "check-circle",
      },
    ];

    const exams: TeacherExamSummary[] = teacher.examinations.map((exam) => ({
      id: exam.id,
      title: exam.title,
      subjectName: exam.subject.name,
      className: getExamTargetClassName(exam),
      questionCount: exam._count.questions,
      durationMinutes: exam.durationMinutes,
      scheduleLabel: formatExamSchedule(exam.startAt),
      endAt: exam.endAt.toISOString(),
      startAt: exam.startAt.toISOString(),
      status: exam.status,
    }));

    return {
      stats,
      exams,
      profile: {
        nuptk: teacher.nuptk,
        subjectNames,
        homeroomClassNames: teacher.homeroomClasses.map((cls) => cls.name),
      },
      source: "supabase",
    };
  } catch (error) {
    console.error("[Queries] Gagal memuat dashboard guru dari Supabase:", error);
    return {
      stats: [],
      exams: [],
      profile: null,
      source: "error",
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
      select: {
        id: true,
        classId: true,
        majorId: true,
        class: { select: { id: true, name: true, gradeLevel: true, majorId: true } },
      },
    });

    if (!student) {
      return {
        stats: STUDENT_STATS,
        exams: STUDENT_EXAMS,
        source: "demo",
      };
    }

    const [examinations, subjectCount, attempts] = await Promise.all([
      prisma.examination.findMany({
        where: {
          status: "PUBLISHED",
          OR: [
            { classId: student.classId },
            { classId: null, targetClasses: { none: {} } },
            ...(student.class.majorId ?? student.majorId
              ? [{
                  targetClasses: {
                    some: {
                      class: {
                        gradeLevel: student.class.gradeLevel,
                        majorId: student.class.majorId ?? student.majorId,
                      },
                    },
                  },
                }]
              : []),
            ...(student.class.majorId ?? student.majorId
              ? [{
                  class: {
                    is: {
                      gradeLevel: student.class.gradeLevel,
                      majorId: student.class.majorId ?? student.majorId,
                    },
                  },
                }]
              : []),
          ],
        },
        select: {
          id: true,
          title: true,
          startAt: true,
          endAt: true,
          durationMinutes: true,
          subject: { select: { name: true } },
          teacher: {
            select: {
              fullName: true,
              user: { select: { fullName: true } },
            },
          },
        },
        orderBy: { startAt: "asc" },
      }),
      prisma.subject.count({ where: { isActive: true } }),
      prisma.examAttempt.findMany({
        where: { studentId: student.id, examination: { status: "PUBLISHED" } },
        select: {
          examinationId: true,
          status: true,
          result: { select: { isPublished: true, percentage: true } },
        },
      }),
    ]);

    const now = new Date();
    const attemptByExamId = new Map(
      attempts.map((attempt) => [attempt.examinationId, attempt])
    );

    const exams: StudentExamScheduleItem[] = examinations.map((exam) => {
      const attempt = attemptByExamId.get(exam.id);
      const isFinished =
        attempt?.status === "SUBMITTED" || attempt?.status === "GRADED";
      const isAvailable =
        !isFinished &&
        (attempt?.status === "IN_PROGRESS" ||
          (now >= exam.startAt && now < exam.endAt));
      const isExpired =
        !isFinished &&
        attempt?.status !== "IN_PROGRESS" &&
        now > exam.endAt;

      const state: StudentExamScheduleItem["state"] = isFinished
        ? "Selesai"
        : isAvailable
          ? "Tersedia"
          : isExpired
            ? "Terlewat"
            : "Terjadwal";

      const publishedScore =
        attempt?.result && attempt.result.isPublished
          ? Math.round(attempt.result.percentage * 10) / 10
          : null;

      return {
        id: exam.id,
        title: exam.title,
        subjectName: exam.subject.name,
        teacherName:
          exam.teacher.fullName ?? exam.teacher.user?.fullName ?? "Guru",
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
        select: {
          id: true,
          nisn: true,
          nis: true,
          seatNumber: true,
          lastSeenAt: true,
          class: { select: { name: true, major: { select: { name: true } } } },
          major: { select: { name: true } },
          user: { select: { fullName: true, isActive: true } },
        },
        orderBy: {
          user: { fullName: "asc" },
        },
      }),
      prisma.class.findMany({
        select: {
          name: true,
          examTokenEncrypted: true,
          examTokenExpiresAt: true,
          major: { select: { name: true } },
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
          lastSeenAt: student.lastSeenAt?.toISOString() ?? null,
          grade: group.grade,
          majorCode: group.code,
        })),
      };
    });
  } catch (error) {
    console.error("[Queries] Gagal memuat tabel siswa dari Supabase:", error);
    return emptyGroups;
  }
}

