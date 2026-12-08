import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { updateStudentSchema } from "@/lib/validations/student";

type RouteContext = {
  params: Promise<{ studentId: string }>;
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
      { success: false, message: "Hanya Admin yang dapat mengubah data siswa." },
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

export async function PATCH(request: Request, context: RouteContext) {
  const authError = await authorizeAdmin();
  if (authError) return authError;

  const { studentId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Format data tidak valid." },
      { status: 400 }
    );
  }

  try {
    const student = await prisma.student.findUnique({
      where: { id: studentId },
      include: { user: true },
    });
    if (!student) {
      return NextResponse.json(
        { success: false, message: "Data siswa tidak ditemukan." },
        { status: 404 }
      );
    }

    if (
      typeof body === "object" &&
      body !== null &&
      Object.keys(body).length === 1 &&
      typeof (body as { isActive?: unknown }).isActive === "boolean"
    ) {
      const { isActive } = body as { isActive: boolean };
      await prisma.user.update({
        where: { id: student.userId },
        data: { isActive },
      });
      return NextResponse.json(
        {
          success: true,
          message: isActive ? "Akun siswa diaktifkan kembali." : "Akun siswa dinonaktifkan. Riwayat ujian tetap tersimpan.",
        },
        { headers: { "Cache-Control": "no-store, private" } }
      );
    }

    const parsed = updateStudentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message ?? "Data siswa tidak valid.",
        },
        { status: 400 }
      );
    }

    const { fullName, nisn, seatNumber, grade, majorCode } = parsed.data;
    const className = `${grade} ${majorCode}`;
    const classRecord = await prisma.class.findFirst({
      where: {
        name: className,
        academicYear: { isActive: true },
        major: { code: majorCode },
      },
      select: { id: true, majorId: true },
    });
    if (!classRecord) {
      return NextResponse.json(
        { success: false, message: `Kelas ${className} belum tersedia pada tahun ajaran aktif.` },
        { status: 409 }
      );
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: student.userId },
        data: {
          fullName,
          username: `siswa_${nisn}`,
          email: `${nisn}@siswa.edutest.sch.id`,
        },
      }),
      prisma.student.update({
        where: { id: studentId },
        data: {
          nis: nisn,
          nisn,
          seatNumber: seatNumber || null,
          classId: classRecord.id,
          majorId: classRecord.majorId,
        },
      }),
    ]);

    return NextResponse.json(
      { success: true, message: `Data ${fullName} berhasil diperbarui.` },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const target = String(error.meta?.target ?? "");
      const message = target.includes("seatNumber")
        ? "Nomor bangku tersebut sudah digunakan siswa lain."
        : target.includes("username") || target.includes("email")
          ? "NISN tersebut sudah terhubung ke akun lain."
          : "NISN tersebut sudah digunakan siswa lain.";
      return NextResponse.json(
        { success: false, message },
        { status: 409 }
      );
    }
    console.error("[AdminStudentPATCH] Gagal memperbarui siswa:", error);
    return NextResponse.json(
      { success: false, message: "Gagal menyimpan perubahan data siswa." },
      { status: 500 }
    );
  }
}
