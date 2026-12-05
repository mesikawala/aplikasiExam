import { NextResponse } from "next/server";
import { Prisma, Role } from "@prisma/client";
import { hashPassword } from "@/lib/auth/password";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { createStudentSchema } from "@/lib/validations/student";

const GRADE_TO_LEVEL: Record<"X" | "XI" | "XII", number> = {
  X: 10,
  XI: 11,
  XII: 12,
};

const MAJOR_NAMES: Record<"RPL" | "AKL", string> = {
  RPL: "Rekayasa Perangkat Lunak",
  AKL: "Akuntansi & Keuangan Lembaga",
};

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json(
        { success: false, message: "Sesi login tidak ditemukan." },
        { status: 401 }
      );
    }

    if (session.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Hanya Admin yang dapat menambah siswa." },
        { status: 403 }
      );
    }

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Database Supabase belum dikonfigurasi pada DATABASE_URL.",
        },
        { status: 503 }
      );
    }

    const body = await request.json();
    const parsed = createStudentSchema.safeParse(body);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          success: false,
          message: firstIssue?.message ?? "Data siswa tidak valid.",
        },
        { status: 400 }
      );
    }

    const { fullName, seatNumber, nisn, grade, majorCode, token } = parsed.data;
    const rawToken = token.length >= 6 ? token : "123456";
    const passwordHash = await hashPassword(rawToken);
    const className = `${grade} ${majorCode}`;
    const gradeLevel = GRADE_TO_LEVEL[grade];
    const majorName = MAJOR_NAMES[majorCode];

    const created = await prisma.$transaction(async (tx) => {
      let academicYear = await tx.academicYear.findFirst({
        where: { isActive: true },
      });

      if (!academicYear) {
        academicYear = await tx.academicYear.upsert({
          where: { name: "2026/2027" },
          update: { isActive: true },
          create: {
            name: "2026/2027",
            startDate: new Date("2026-07-13"),
            endDate: new Date("2027-06-25"),
            isActive: true,
          },
        });
      }

      const major = await tx.major.upsert({
        where: { code: majorCode },
        update: {},
        create: {
          code: majorCode,
          name: majorName,
        },
      });

      const classRecord = await tx.class.upsert({
        where: {
          name_academicYearId: {
            name: className,
            academicYearId: academicYear.id,
          },
        },
        update: {
          majorId: major.id,
          gradeLevel,
        },
        create: {
          name: className,
          gradeLevel,
          majorId: major.id,
          academicYearId: academicYear.id,
        },
      });

      const username = `siswa_${nisn}`;
      const email = `${nisn}@siswa.edutest.sch.id`;

      const user = await tx.user.create({
        data: {
          email,
          username,
          fullName,
          passwordHash,
          role: Role.STUDENT,
          isActive: true,
          student: {
            create: {
              nis: nisn,
              nisn,
              seatNumber,
              classId: classRecord.id,
              majorId: major.id,
            },
          },
        },
        include: {
          student: true,
        },
      });

      return user;
    });

    return NextResponse.json(
      {
        success: true,
        message: `Siswa ${created.fullName} berhasil ditambahkan ke kelas ${className}.`,
        student: {
          id: created.student?.id ?? created.id,
          fullName: created.fullName,
          nisn,
          seatNumber,
          className,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const target = String(error.meta?.target ?? "");
      if (target.includes("seatNumber")) {
        return NextResponse.json(
          {
            success: false,
            message: "Nomor bangku tersebut sudah terdaftar pada siswa lain.",
          },
          { status: 409 }
        );
      }
      return NextResponse.json(
        {
          success: false,
          message: "NISN tersebut sudah terdaftar pada siswa lain.",
        },
        { status: 409 }
      );
    }

    console.error("[AdminStudentsPOST] Gagal menyimpan siswa:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Terjadi kesalahan saat menyimpan data siswa ke Supabase.",
      },
      { status: 500 }
    );
  }
}

