import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { decryptSecretText } from "@/lib/auth/crypto";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { teacherProfileSchema } from "@/lib/validations/teacher";

type RouteContext = {
  params: Promise<{ teacherId: string }>;
};

async function authorizeAdmin() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { success: false, message: "Sesi login tidak ditemukan." },
      { status: 401 }
    );
  }
  if (session.role !== "ADMIN") {
    return NextResponse.json(
      { success: false, message: "Hanya Admin yang dapat mengelola data guru." },
      { status: 403 }
    );
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { success: false, message: "Database Supabase belum dikonfigurasi." },
      { status: 503 }
    );
  }
  return null;
}

export async function GET(_request: Request, context: RouteContext) {
  const authError = await authorizeAdmin();
  if (authError) return authError;
  const { teacherId } = await context.params;

  try {
    const teacher = await prisma.teacher.findUnique({
      where: { id: teacherId },
      select: { loginTokenEncrypted: true },
    });
    if (!teacher) {
      return NextResponse.json(
        { success: false, message: "Data guru tidak ditemukan." },
        { status: 404 }
      );
    }

    const token = decryptSecretText(teacher.loginTokenEncrypted);
    if (!token) {
      return NextResponse.json(
        { success: false, message: "Token belum tersedia atau tidak dapat dibuka. Buat token baru untuk guru ini." },
        { status: 409, headers: { "Cache-Control": "no-store, private" } }
      );
    }
    return NextResponse.json(
      { success: true, token },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    console.error("[AdminTeacherGET] Gagal membuka token guru:", error);
    return NextResponse.json(
      { success: false, message: "Gagal mengambil token guru." },
      { status: 500, headers: { "Cache-Control": "no-store, private" } }
    );
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const authError = await authorizeAdmin();
  if (authError) return authError;
  const { teacherId } = await context.params;

  try {
    const body = await request.json();
    const parsed = teacherProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message ?? "Data guru tidak valid." },
        { status: 400 }
      );
    }

    const teacher = await prisma.teacher.findUnique({
      where: { id: teacherId },
      select: { id: true, userId: true },
    });
    if (!teacher) {
      return NextResponse.json(
        { success: false, message: "Data guru tidak ditemukan." },
        { status: 404 }
      );
    }
    if (parsed.data.email && !teacher.userId) {
      return NextResponse.json(
        { success: false, message: "Akun login guru belum terhubung, jadi email tidak dapat disimpan." },
        { status: 409 }
      );
    }

    const { fullName, email: suppliedEmail, nuptk, phone, subjectIds, classId } = parsed.data;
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
    if (homeroomClass?.homeroomTeacherId && homeroomClass.homeroomTeacherId !== teacher.id) {
      return NextResponse.json(
        { success: false, message: "Wali kelas untuk kelas tersebut sudah ditentukan." },
        { status: 409 }
      );
    }

    const safeIdentity = nuptk.toLowerCase().replace(/[^a-z0-9]/g, "");
    const email = suppliedEmail || `guru.${safeIdentity}@edutest.sch.id`;
    await prisma.teacher.update({
      where: { id: teacherId },
      data: {
        fullName,
        nuptk,
        phone: phone || null,
        ...(teacher.userId
          ? {
              user: {
                update: {
                  fullName,
                  username: nuptk.toLowerCase(),
                  email,
                },
              },
            }
          : {}),
        subjects: {
          deleteMany: {},
          ...(uniqueSubjectIds.length > 0
            ? {
                create: uniqueSubjectIds.map((subjectId) => ({
                  subject: { connect: { id: subjectId } },
                })),
              }
            : {}),
        },
        homeroomClasses: {
          set: homeroomClass ? [{ id: homeroomClass.id }] : [],
        },
      },
    });

    return NextResponse.json(
      { success: true, message: `Data guru ${fullName} berhasil diperbarui.` },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: String(error.meta?.target ?? "").includes("email")
            ? "Email tersebut sudah digunakan akun lain."
            : "NUPTK tersebut sudah terdaftar.",
        },
        { status: 409 }
      );
    }
    console.error("[AdminTeacherPATCH] Gagal memperbarui guru:", error);
    return NextResponse.json(
      { success: false, message: "Gagal menyimpan perubahan data guru." },
      { status: 500 }
    );
  }
}
