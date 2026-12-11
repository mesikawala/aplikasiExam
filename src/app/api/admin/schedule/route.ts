import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { schoolScheduleSchema } from "@/lib/schedule/validation";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ success: false, message: "Sesi login tidak ditemukan." }, { status: 401 });
  if (session.role !== "ADMIN") return NextResponse.json({ success: false, message: "Hanya admin yang dapat mengganti jadwal." }, { status: 403 });
  if (!isDatabaseConfigured()) return NextResponse.json({ success: false, message: "Database belum dikonfigurasi." }, { status: 503 });

  try {
    const body: unknown = await request.json();
    const parsed = schoolScheduleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, message: "Data jadwal tidak lengkap atau tidak valid." }, { status: 400 });
    }
    const data = parsed.data;
    await prisma.schoolSchedule.upsert({
      where: { id: "active" },
      create: {
        id: "active",
        title: data.title,
        dateRange: data.dateRange,
        sourceFileName: data.sourceFileName,
        rows: data.rows as Prisma.InputJsonValue,
        uploadedById: session.id,
      },
      update: {
        title: data.title,
        dateRange: data.dateRange,
        sourceFileName: data.sourceFileName,
        rows: data.rows as Prisma.InputJsonValue,
        uploadedById: session.id,
      },
    });
    return NextResponse.json({ success: true, message: "Jadwal berhasil diperbarui." }, {
      headers: { "Cache-Control": "no-store, private" },
    });
  } catch (error) {
    console.error("[AdminSchedulePOST] Gagal menyimpan jadwal:", error);
    return NextResponse.json({ success: false, message: "Jadwal gagal disimpan. Periksa koneksi database." }, { status: 500 });
  }
}
