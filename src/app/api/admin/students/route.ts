import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { Prisma, Role } from "@prisma/client";
import { hashPassword } from "@/lib/auth/password";
import { getCurrentSession } from "@/lib/auth/session";
import { ensureClassRecord } from "@/lib/db/classes";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { createStudentSchema } from "@/lib/validations/student";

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

    const { fullName, seatNumber, nisn, grade, majorCode } = parsed.data;
    const initialSecret = randomBytes(32).toString("hex");
    const passwordHash = await hashPassword(initialSecret);

    const created = await prisma.$transaction(async (tx) => {
      const { major, classRecord, className } = await ensureClassRecord(
        tx,
        grade,
        majorCode
      );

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

      return { user, className };
    });

    return NextResponse.json(
      {
        success: true,
        message: `Siswa ${created.user.fullName} berhasil ditambahkan ke kelas ${created.className}.`,
        student: {
          id: created.user.student?.id ?? created.user.id,
          fullName: created.user.fullName,
          nisn,
          seatNumber,
          className: created.className,
        },
      },
      { status: 201, headers: { "Cache-Control": "no-store, private" } }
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
