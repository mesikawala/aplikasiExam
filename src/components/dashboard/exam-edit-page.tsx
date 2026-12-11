import Link from "next/link";
import { AdminExamCreateForm } from "@/components/dashboard/admin-exam-create-form";
import { CURRENT_SEMESTER_LABEL } from "@/config/academic-period";
import { prisma } from "@/lib/prisma";

interface ExamEditPageProps {
  examinationId: string;
  mode: "ADMIN" | "TEACHER";
  userId: string;
}

function localDateTimeParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}`,
  };
}

function EditUnavailable({ message, mode }: { message: string; mode: "ADMIN" | "TEACHER" }) {
  const listHref = mode === "TEACHER" ? "/guru/ujian" : "/admin/ujian";
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-3xl font-medium tracking-tight text-slate-900">Edit Ujian</h1>
      <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{message}</p>
      <Link href={listHref} className="inline-flex min-h-10 items-center rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50">Kembali ke Kelola Ujian</Link>
    </div>
  );
}

export async function ExamEditPage({ examinationId, mode, userId }: ExamEditPageProps) {
  try {
    const exam = await prisma.examination.findUnique({
      where: { id: examinationId },
      include: {
        subject: { select: { id: true, name: true } },
        teacher: { select: { id: true, userId: true, fullName: true, user: { select: { fullName: true } } } },
        class: { select: { gradeLevel: true, major: { select: { code: true } } } },
        targetClasses: { include: { class: { select: { gradeLevel: true, major: { select: { code: true } } } } } },
        academicYear: { select: { name: true } },
        questions: {
          orderBy: { orderIndex: "asc" },
          include: { options: { orderBy: { label: "asc" } } },
        },
        _count: { select: { attempts: true } },
      },
    });

    if (!exam) return <EditUnavailable mode={mode} message="Ujian tidak ditemukan atau sudah dihapus." />;
    if (exam.status === "ARCHIVED") return <EditUnavailable mode={mode} message="Ujian ini sudah diarsipkan sehingga tidak dapat diedit." />;
    if (mode === "TEACHER" && exam.teacher.userId !== userId) {
      return <EditUnavailable mode={mode} message="Guru hanya dapat mengedit ujian draf miliknya sendiri." />;
    }
    if (mode === "TEACHER" && exam.status !== "DRAFT") {
      return <EditUnavailable mode={mode} message="Ujian yang sudah diterbitkan hanya dapat diedit oleh admin." />;
    }
    if (exam._count.attempts > 0) {
      return <EditUnavailable mode={mode} message="Ujian ini sudah memiliki percobaan siswa. Soal dan kunci dikunci agar jawaban serta riwayat nilai tetap utuh." />;
    }
    const targetClasses = exam.targetClasses.map(({ class: targetClass }) => targetClass);
    const legacyTarget = exam.class ? [exam.class] : [];
    const resolvedTargets = targetClasses.length ? targetClasses : legacyTarget;
    const targetGrade = resolvedTargets[0]?.gradeLevel;
    const targetMajorCodes = [...new Set(resolvedTargets.map((target) => target.major?.code).filter((code): code is string => Boolean(code)))];
    if (!targetGrade || ![10, 11, 12].includes(targetGrade) || !targetMajorCodes.length || resolvedTargets.some((target) => target.gradeLevel !== targetGrade)) {
      return <EditUnavailable mode={mode} message="Data tingkat atau jurusan ujian ini tidak lengkap. Minta admin memeriksa data kelasnya." />;
    }

    const teacher = mode === "TEACHER"
      ? await prisma.teacher.findUnique({
          where: { userId },
          select: {
            id: true,
            subjects: {
              where: { subject: { isActive: true } },
              select: { subject: { select: { id: true, name: true } } },
            },
          },
        })
      : null;

    if (mode === "TEACHER" && (!teacher || !teacher.subjects.some(({ subject }) => subject.id === exam.subjectId))) {
      return <EditUnavailable mode={mode} message="Mata pelajaran ujian ini tidak lagi ditugaskan kepada akun Anda. Hubungi admin untuk memperbarui penugasan." />;
    }

    let subjects: Array<{ id: string; name: string }>;
    let teachers: Array<{ id: string; fullName: string | null; user: { fullName: string | null } | null }>;
    if (mode === "ADMIN") {
      const adminOptions = await Promise.all([
          prisma.subject.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
          prisma.teacher.findMany({
            where: { OR: [{ userId: null }, { user: { isActive: true } }] },
            include: { user: { select: { fullName: true } } },
            orderBy: { fullName: "asc" },
          }),
        ]);
      subjects = adminOptions[0];
      teachers = adminOptions[1];
    } else {
      subjects = teacher!.subjects.map(({ subject }) => subject);
      teachers = [];
    }

    const localStart = localDateTimeParts(exam.startAt);
    const grade = targetGrade === 10 ? "X" : targetGrade === 11 ? "XI" : "XII";
    return (
      <AdminExamCreateForm
        mode={mode}
        teacherId={mode === "TEACHER" ? teacher!.id : undefined}
        examinationId={exam.id}
        academicYearName={exam.academicYear.name}
        semesterLabel={CURRENT_SEMESTER_LABEL}
        subjects={subjects}
        teachers={teachers.map((item) => ({ id: item.id, name: item.fullName ?? item.user?.fullName ?? "Guru" }))}
        initialExam={{
          title: exam.title,
          subjectId: exam.subjectId,
          teacherId: exam.teacherId,
          grade,
          majorCodes: targetMajorCodes as Array<"RPL" | "AKL">,
          startDate: localStart.date,
          startTime: localStart.time,
          durationMinutes: exam.durationMinutes,
          questions: exam.questions.map((question) => ({
            prompt: question.prompt,
            options: question.options.map(({ label, content }) => ({ label: label as "A" | "B" | "C" | "D" | "E", content })),
            correctLabel: question.options.find((option) => option.isCorrect)?.label as "A" | "B" | "C" | "D" | "E" | undefined ?? null,
          })),
        }}
      />
    );
  } catch (error) {
    console.error("[ExamEditPage] Gagal memuat editor ujian:", error);
    return <EditUnavailable mode={mode} message="Data ujian belum dapat dimuat. Periksa koneksi database lalu coba lagi." />;
  }
}
