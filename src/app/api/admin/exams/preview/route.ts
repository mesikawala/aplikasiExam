import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { parseExamDocxFile } from "@/lib/exams/docx-import";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ success: false, message: "Sesi login tidak ditemukan." }, { status: 401 });
  }
  if (session.role !== "ADMIN" && session.role !== "TEACHER") {
    return NextResponse.json({ success: false, message: "Hanya admin atau guru yang dapat mengimpor soal." }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ success: false, message: "Pilih file DOCX terlebih dahulu." }, { status: 400 });
    }
    if (file.size > 4 * 1024 * 1024) {
      return NextResponse.json({ success: false, message: "Ukuran file maksimal 4 MB." }, { status: 413 });
    }

    const questions = parseExamDocxFile(file.name, Buffer.from(await file.arrayBuffer()));
    return NextResponse.json(
      { success: true, questions, count: questions.length },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "File DOCX tidak dapat dibaca.";
    return NextResponse.json({ success: false, message }, { status: 422 });
  }
}
