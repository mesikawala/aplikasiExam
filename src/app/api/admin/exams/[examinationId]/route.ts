import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { createExamSchema } from "@/lib/validations/exam";
import { GRADE_TO_LEVEL, MAJOR_NAMES } from "@/config/classes";

type RouteContext = {
  params: Promise<{ examinationId: string }>;
};

export async function PATCH(request: Request, { params }: RouteContext) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { success: false, message: "Sesi login tidak ditemukan." },
      { status: 401 }
    );
  }
  if (session.role !== "ADMIN" && session.role !== "TEACHER") {
    return NextResponse.json(
      { success: false, message: "Hanya guru atau admin yang dapat mengelola ujian." },
      { status: 403 }
    );
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { success: false, message: "Database Supabase belum dikonfigurasi." },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => null);
  const action = body && typeof body === "object" ? body.action : null;
  if (action !== "publish" && action !== "archive") {
    return NextResponse.json(
      { success: false, message: "Aksi ujian tidak valid." },
      { status: 400 }
    );
  }

  const { examinationId } = await params;

  try {
    const examination = await prisma.examination.findUnique({
      where: { id: examinationId },
      select: {
        id: true,
        status: true,
        teacherId: true,
        endAt: true,
        _count: { select: { questions: true } },
      },
    });

    if (!examination) {
      return NextResponse.json(
        { success: false, message: "Ujian tidak ditemukan." },
        { status: 404 }
      );
    }

    if (session.role === "TEACHER") {
      const teacher = await prisma.teacher.findUnique({
        where: { userId: session.id },
        select: { id: true },
      });
      if (!teacher || teacher.id !== examination.teacherId) {
        return NextResponse.json(
          { success: false, message: "Guru hanya dapat mengelola ujian miliknya." },
          { status: 403 }
        );
      }
    }

    if (action === "publish") {
      if (examination.status !== "DRAFT") {
        return NextResponse.json(
          { success: false, message: "Hanya ujian berstatus draf yang bisa diterbitkan." },
          { status: 409 }
        );
      }
      if (examination._count.questions < 1) {
        return NextResponse.json(
          { success: false, message: "Tambahkan minimal satu soal sebelum menerbitkan ujian." },
          { status: 400 }
        );
      }
      const questions = await prisma.question.findMany({
        where: {
          examinationId: examination.id,
        },
        select: { options: { select: { isCorrect: true } } },
      });
      const invalidAnswerKeyCount = questions.filter(
        (question) => question.options.filter((option) => option.isCorrect).length !== 1
      ).length;
      if (invalidAnswerKeyCount > 0) {
        return NextResponse.json(
          { success: false, message: `Ada ${invalidAnswerKeyCount} soal yang belum memiliki tepat satu kunci jawaban. Periksa kunci tiap soal sebelum menerbitkan.` },
          { status: 400 }
        );
      }

      const update = await prisma.examination.updateMany({
        where: { id: examination.id, status: "DRAFT" },
        data: { status: "PUBLISHED" },
      });
      if (update.count !== 1) {
        return NextResponse.json(
          { success: false, message: "Status ujian berubah. Muat ulang daftar lalu coba lagi." },
          { status: 409 }
        );
      }

      return NextResponse.json(
        { success: true, message: "Ujian diterbitkan dan tersedia untuk siswa sesuai kelas dan jadwal." },
        { headers: { "Cache-Control": "no-store, private" } }
      );
    }

    if (session.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Hanya admin yang dapat mengarsipkan ujian terpublikasi." },
        { status: 403 }
      );
    }
    if (examination.status !== "PUBLISHED") {
      return NextResponse.json(
        { success: false, message: "Hanya ujian terpublikasi yang dapat dihapus dari daftar." },
        { status: 409 }
      );
    }
    const activeAttempts = await prisma.examAttempt.count({
      where: { examinationId: examination.id, status: "IN_PROGRESS" },
    });
    if (activeAttempts > 0) {
      return NextResponse.json(
        { success: false, message: "Masih ada siswa yang sedang mengerjakan. Ujian belum bisa diarsipkan." },
        { status: 409 }
      );
    }

    const update = await prisma.examination.updateMany({
      where: {
        id: examination.id,
        status: "PUBLISHED",
      },
      data: { status: "ARCHIVED" },
    });
    if (update.count !== 1) {
      return NextResponse.json(
        { success: false, message: "Status ujian berubah. Muat ulang daftar lalu coba lagi." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: true, message: "Ujian dihapus dari daftar aktif. Riwayat jawaban dan hasil tetap tersimpan." },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    console.error("[AdminExamsPATCH] Gagal mengubah status ujian:", error);
    return NextResponse.json(
      { success: false, message: "Perubahan ujian belum berhasil disimpan. Periksa koneksi database." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request, { params }: RouteContext) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ success: false, message: "Sesi login tidak ditemukan." }, { status: 401 });
  if (session.role !== "ADMIN" && session.role !== "TEACHER") {
    return NextResponse.json({ success: false, message: "Hanya admin atau guru yang dapat mengedit ujian." }, { status: 403 });
  }
  if (!isDatabaseConfigured()) return NextResponse.json({ success: false, message: "Database Supabase belum dikonfigurasi." }, { status: 503 });

  const body = await request.json().catch(() => null);
  const parsed = createExamSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: parsed.error.issues[0]?.message ?? "Data ujian belum lengkap." }, { status: 400 });
  }

  const input = parsed.data;
  const startAt = new Date(`${input.startAtLocal}:00+07:00`);
  if (Number.isNaN(startAt.getTime())) return NextResponse.json({ success: false, message: "Tanggal atau jam ujian tidak valid." }, { status: 400 });
  const endAt = new Date(startAt.getTime() + input.durationMinutes * 60_000);
  const { examinationId } = await params;

  try {
    const examination = await prisma.$transaction(async (tx) => {
      const current = await tx.examination.findUnique({
        where: { id: examinationId },
        select: {
          id: true,
          status: true,
          teacherId: true,
          academicYearId: true,
        },
      });
      if (!current || current.status === "ARCHIVED") throw new Error("EXAM_NOT_EDITABLE");

      if (session.role === "TEACHER") {
        const teacher = await tx.teacher.findUnique({ where: { userId: session.id }, select: { id: true } });
        if (!teacher || teacher.id !== current.teacherId) throw new Error("NOT_EXAM_OWNER");
        if (current.status !== "DRAFT") throw new Error("PUBLISHED_TEACHER_LOCKED");
      }

      const attemptCount = await tx.examAttempt.count({ where: { examinationId: current.id } });
      if (attemptCount > 0) throw new Error("EXAM_HAS_ATTEMPTS");

      const subject = await tx.subject.findFirst({ where: { id: input.subjectId, isActive: true }, select: { id: true } });
      if (!subject) throw new Error("SUBJECT_UNAVAILABLE");

      let teacherId = current.teacherId;
      if (session.role === "TEACHER") {
        const assignment = await tx.teacherSubject.findUnique({
          where: { teacherId_subjectId: { teacherId: current.teacherId, subjectId: input.subjectId } },
          select: { id: true },
        });
        if (!assignment) throw new Error("SUBJECT_NOT_ASSIGNED");
      } else {
        const teacher = await tx.teacher.findFirst({
          where: { id: input.teacherId, OR: [{ userId: null }, { user: { isActive: true } }] },
          select: { id: true },
        });
        if (!teacher) throw new Error("TEACHER_UNAVAILABLE");
        teacherId = teacher.id;
      }

      const targetClassRecords = [];
      for (const majorCode of input.majorCodes) {
        const major = await tx.major.upsert({
          where: { code: majorCode },
          update: {},
          create: { code: majorCode, name: MAJOR_NAMES[majorCode] },
        });
        const className = `${input.grade} ${majorCode}`;
        const classRecord = await tx.class.upsert({
          where: { name_academicYearId: { name: className, academicYearId: current.academicYearId } },
          update: { majorId: major.id, gradeLevel: GRADE_TO_LEVEL[input.grade] },
          create: {
            name: className,
            gradeLevel: GRADE_TO_LEVEL[input.grade],
            majorId: major.id,
            academicYearId: current.academicYearId,
          },
          select: { id: true },
        });
        targetClassRecords.push(classRecord);
      }

      await tx.examinationTarget.deleteMany({ where: { examinationId: current.id } });

      await tx.question.deleteMany({ where: { examinationId: current.id } });
      const updated = await tx.examination.update({
        where: { id: current.id },
        data: {
          title: input.title,
          subjectId: subject.id,
          teacherId,
          classId: targetClassRecords[0].id,
          targetClasses: {
            create: targetClassRecords.map(({ id }) => ({ classId: id })),
          },
          durationMinutes: input.durationMinutes,
          startAt,
          endAt,
          questions: {
            create: input.questions.map((question, orderIndex) => ({
              prompt: question.prompt,
              orderIndex,
              type: "MULTIPLE_CHOICE",
              options: {
                create: question.options.map((option) => ({
                  label: option.label,
                  content: option.content,
                  isCorrect: option.label === question.correctLabel,
                })),
              },
            })),
          },
        },
        select: { id: true, title: true, status: true },
      });
      return updated;
    }, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      maxWait: 10_000,
      timeout: 20_000,
    });

    return NextResponse.json({ success: true, message: "Perubahan ujian berhasil disimpan.", examination }, { headers: { "Cache-Control": "no-store, private" } });
  } catch (error) {
    const knownMessages: Record<string, { message: string; status: number }> = {
      EXAM_NOT_EDITABLE: { message: "Ujian tidak ditemukan atau sudah diarsipkan.", status: 404 },
      NOT_EXAM_OWNER: { message: "Guru hanya dapat mengedit ujian draf miliknya sendiri.", status: 403 },
      PUBLISHED_TEACHER_LOCKED: { message: "Ujian yang sudah diterbitkan hanya dapat diedit oleh admin.", status: 403 },
      EXAM_HAS_ATTEMPTS: { message: "Ujian sudah memiliki percobaan siswa. Soal dikunci agar jawaban dan riwayat nilai tetap aman.", status: 409 },
      SUBJECT_UNAVAILABLE: { message: "Mata pelajaran tidak ditemukan atau sedang tidak aktif.", status: 400 },
      SUBJECT_NOT_ASSIGNED: { message: "Anda hanya dapat memilih mata pelajaran yang ditugaskan kepada Anda.", status: 403 },
      TEACHER_UNAVAILABLE: { message: "Guru yang dipilih tidak ditemukan atau tidak aktif.", status: 400 },
    };
    if (error instanceof Error && knownMessages[error.message]) {
      const known = knownMessages[error.message];
      return NextResponse.json({ success: false, message: known.message }, { status: known.status });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      return NextResponse.json({ success: false, message: "Ujian sedang berubah atau ada siswa yang baru mulai. Muat ulang, lalu coba lagi." }, { status: 409 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2028") {
      return NextResponse.json({ success: false, message: "Koneksi database mengakhiri transaksi sebelum selesai. Coba simpan kembali; jika berulang, periksa log server untuk detail Prisma." }, { status: 503 });
    }
    console.error("[AdminExamsPUT] Gagal mengedit ujian:", error);
    return NextResponse.json({ success: false, message: "Perubahan ujian belum berhasil disimpan. Periksa koneksi database." }, { status: 500 });
  }
}
