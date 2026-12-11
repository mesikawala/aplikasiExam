import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { GRADE_TO_LEVEL, MAJOR_NAMES } from "@/config/classes";
import { createExamSchema } from "@/lib/validations/exam";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ success: false, message: "Sesi login tidak ditemukan." }, { status: 401 });
  }
  if (session.role !== "ADMIN" && session.role !== "TEACHER") {
    return NextResponse.json({ success: false, message: "Hanya admin atau guru yang dapat menambah ujian." }, { status: 403 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ success: false, message: "Database Supabase belum dikonfigurasi." }, { status: 503 });
  }

  try {
    const body = await request.json();
    const parsed = createExamSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message ?? "Data ujian belum lengkap." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const startAt = new Date(`${input.startAtLocal}:00+07:00`);
    if (Number.isNaN(startAt.getTime())) {
      return NextResponse.json({ success: false, message: "Tanggal atau jam ujian tidak valid." }, { status: 400 });
    }
    const endAt = new Date(startAt.getTime() + input.durationMinutes * 60_000);

    const [activeYear, subject] = await Promise.all([
      prisma.academicYear.findFirst({ where: { isActive: true }, select: { id: true } }),
      prisma.subject.findFirst({ where: { id: input.subjectId, isActive: true }, select: { id: true } }),
    ]);

    let teacherId = input.teacherId;
    if (session.role === "TEACHER") {
      const assignedTeacher = await prisma.teacher.findUnique({
        where: { userId: session.id },
        select: { id: true },
      });
      if (!assignedTeacher) {
        return NextResponse.json(
          { success: false, message: "Profil guru tidak ditemukan." },
          { status: 403 }
        );
      }
      const subjectAssignment = await prisma.teacherSubject.findUnique({
        where: {
          teacherId_subjectId: {
            teacherId: assignedTeacher.id,
            subjectId: input.subjectId,
          },
        },
        select: { id: true },
      });
      if (!subjectAssignment) {
        return NextResponse.json(
          { success: false, message: "Anda hanya dapat membuat ujian untuk mata pelajaran yang ditugaskan kepada Anda." },
          { status: 403 }
        );
      }
      teacherId = assignedTeacher.id;
    } else if (teacherId) {
      const assignedTeacher = await prisma.teacher.findFirst({
        where: {
          id: teacherId,
          OR: [{ userId: null }, { user: { isActive: true } }],
        },
        select: { id: true },
      });
      teacherId = assignedTeacher?.id;
    }

    if (!activeYear || !subject || !teacherId) {
      return NextResponse.json(
        { success: false, message: "Tahun ajaran, mata pelajaran, atau guru belum tersedia." },
        { status: 400 }
      );
    }

    const targetClassRecords = [];
    for (const majorCode of input.majorCodes) {
      const major = await prisma.major.upsert({
        where: { code: majorCode },
        update: {},
        create: { code: majorCode, name: MAJOR_NAMES[majorCode] },
      });
      const className = `${input.grade} ${majorCode}`;
      const classRecord = await prisma.class.upsert({
        where: { name_academicYearId: { name: className, academicYearId: activeYear.id } },
        update: { majorId: major.id, gradeLevel: GRADE_TO_LEVEL[input.grade] },
        create: {
          name: className,
          gradeLevel: GRADE_TO_LEVEL[input.grade],
          majorId: major.id,
          academicYearId: activeYear.id,
        },
        select: { id: true },
      });
      targetClassRecords.push(classRecord);
    }

    const examination = await prisma.examination.create({
      data: {
        title: input.title,
        status: "DRAFT",
        subjectId: subject.id,
        teacherId,
        classId: targetClassRecords[0].id,
        targetClasses: {
          create: targetClassRecords.map(({ id }) => ({ classId: id })),
        },
        academicYearId: activeYear.id,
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
      select: { id: true, title: true },
    });

    return NextResponse.json(
      { success: true, message: "Ujian disimpan sebagai draf.", examination },
      { status: 201, headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      console.error("[AdminExamsPOST] Kesalahan database:", error.code);
    } else {
      console.error("[AdminExamsPOST] Gagal membuat ujian:", error);
    }
    return NextResponse.json({ success: false, message: "Ujian belum berhasil disimpan. Periksa kembali data dan koneksi database." }, { status: 500 });
  }
}
