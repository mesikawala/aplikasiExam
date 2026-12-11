import { NextResponse } from "next/server";
import { Prisma, Role } from "@prisma/client";
import { encryptSecretText } from "@/lib/auth/crypto";
import { hashPassword } from "@/lib/auth/password";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { createTeacherSchema } from "@/lib/validations/teacher";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { success: false, message: "Sesi login tidak ditemukan." },
      { status: 401 }
    );
  }
  if (session.role !== "ADMIN") {
    return NextResponse.json(
      { success: false, message: "Hanya Admin yang dapat menambah guru." },
      { status: 403 }
    );
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { success: false, message: "Database Supabase belum dikonfigurasi." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createTeacherSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message ?? "Data guru tidak valid.",
        },
        { status: 400 }
      );
    }

    const { fullName, email: suppliedEmail, nuptk, phone, subjectIds, classId, token } = parsed.data;
    const uniqueSubjectIds = [...new Set(subjectIds)];
    if (uniqueSubjectIds.length !== subjectIds.length) {
      return NextResponse.json(
        { success: false, message: "Mata pelajaran yang sama dipilih lebih dari sekali." },
        { status: 400 }
      );
    }

    const [subjects, homeroomClass] = await Promise.all([
      uniqueSubjectIds.length > 0
        ? prisma.subject.findMany({
            where: { id: { in: uniqueSubjectIds }, isActive: true },
            select: { id: true },
          })
        : Promise.resolve([]),
      classId
        ? prisma.class.findFirst({
            where: { id: classId, academicYear: { isActive: true } },
            select: { id: true, homeroomTeacherId: true },
          })
        : Promise.resolve(null),
    ]);

    if (subjects.length !== uniqueSubjectIds.length) {
      return NextResponse.json(
        { success: false, message: "Ada mata pelajaran yang tidak ditemukan atau tidak aktif." },
        { status: 400 }
      );
    }
    if (classId && !homeroomClass) {
      return NextResponse.json(
        { success: false, message: "Kelas tidak ditemukan pada tahun ajaran aktif." },
        { status: 400 }
      );
    }
    if (homeroomClass?.homeroomTeacherId) {
      return NextResponse.json(
        { success: false, message: "Wali kelas untuk kelas tersebut sudah ditentukan." },
        { status: 409 }
      );
    }

    const safeIdentity = nuptk.toLowerCase().replace(/[^a-z0-9]/g, "");
    const username = nuptk.toLowerCase();
    const email = suppliedEmail || `guru.${safeIdentity}@edutest.sch.id`;
    const passwordHash = await hashPassword(token);

    const teacher = await prisma.teacher.create({
      data: {
        fullName,
        nuptk,
        phone: phone || null,
        loginTokenEncrypted: encryptSecretText(token),
        user: {
          create: {
            email,
            username,
            fullName,
            passwordHash,
            role: Role.TEACHER,
            isActive: true,
          },
        },
        ...(uniqueSubjectIds.length > 0
          ? {
              subjects: {
                create: uniqueSubjectIds.map((subjectId) => ({
                  subject: { connect: { id: subjectId } },
                })),
              },
            }
          : {}),
        ...(homeroomClass
          ? { homeroomClasses: { connect: { id: homeroomClass.id } } }
          : {}),
      },
      include: {
        subjects: { include: { subject: { select: { name: true } } } },
        homeroomClasses: { select: { name: true } },
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: `Data guru ${fullName} dan token login berhasil disimpan.`,
        teacher: {
          id: teacher.id,
          fullName: teacher.fullName,
          nuptk: teacher.nuptk,
          subjects: teacher.subjects.map((item) => item.subject.name),
          homeroomClasses: teacher.homeroomClasses.map((item) => item.name),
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
      return NextResponse.json(
        {
          success: false,
          message: target.includes("nuptk")
            ? "NUPTK tersebut sudah terdaftar."
            : target.includes("email")
              ? "Email tersebut sudah digunakan akun lain."
              : target.includes("username")
              ? "Akun dengan NUPTK tersebut sudah ada."
              : "Data guru memiliki nilai yang sudah terdaftar.",
        },
        { status: 409 }
      );
    }
    console.error("[AdminTeachersPOST] Gagal menyimpan guru:", error);
    return NextResponse.json(
      { success: false, message: "Gagal menyimpan data guru ke database." },
      { status: 500 }
    );
  }
}
