import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { parseSchoolScheduleDocx } from "@/lib/schedule/docx-import";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ success: false, message: "Sesi login tidak ditemukan." }, { status: 401 });
  if (session.role !== "ADMIN") return NextResponse.json({ success: false, message: "Hanya admin yang dapat mengunggah jadwal." }, { status: 403 });

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) return NextResponse.json({ success: false, message: "Pilih file DOCX terlebih dahulu." }, { status: 400 });
    if (file.size > 4 * 1024 * 1024) return NextResponse.json({ success: false, message: "Ukuran file maksimal 4 MB." }, { status: 413 });
    const schedule = parseSchoolScheduleDocx(file.name, Buffer.from(await file.arrayBuffer()));
    return NextResponse.json({ success: true, schedule, sourceFileName: file.name }, {
      headers: { "Cache-Control": "no-store, private" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Dokumen Word tidak dapat dibaca.";
    return NextResponse.json({ success: false, message }, { status: 422 });
  }
}
