import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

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

    const now = new Date();
    if (examination.status !== "PUBLISHED") {
      return NextResponse.json(
        { success: false, message: "Hanya ujian terpublikasi yang dapat dihapus dari daftar." },
        { status: 409 }
      );
    }
    if (examination.endAt > now) {
      return NextResponse.json(
        { success: false, message: "Ujian hanya dapat diarsipkan setelah jadwalnya selesai." },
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
        endAt: { lte: now },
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
