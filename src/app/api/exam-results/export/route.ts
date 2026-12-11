import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { PASSING_SCORE } from "@/config/grading";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

function privateJson(message: string, status: number) {
  return NextResponse.json(
    { success: false, message },
    { status, headers: { "Cache-Control": "no-store, private" } }
  );
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      default: return "&#39;";
    }
  });
}

function formatDate(value: Date | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(value);
}

function filenameSlug(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase()
    .slice(0, 60) || "ujian";
}

export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session || !["ADMIN", "TEACHER"].includes(session.role)) {
    return privateJson("Hanya admin atau guru yang dapat mengunduh hasil ujian.", 403);
  }
  if (!isDatabaseConfigured()) {
    return privateJson("Database belum dikonfigurasi.", 503);
  }

  const examId = new URL(request.url).searchParams.get("examId")?.trim();
  if (!examId) return privateJson("Pilih ujian yang ingin diunduh.", 400);

  try {
    const teacher = session.role === "TEACHER"
      ? await prisma.teacher.findUnique({
          where: { userId: session.id },
          select: { subjects: { select: { subjectId: true } } },
        })
      : null;
    if (session.role === "TEACHER" && !teacher) {
      return privateJson("Data guru tidak ditemukan.", 403);
    }

    const exam = await prisma.examination.findFirst({
      where: {
        id: examId,
        status: { in: ["PUBLISHED", "ARCHIVED"] },
        ...(teacher
          ? { subjectId: { in: teacher.subjects.map(({ subjectId }) => subjectId) } }
          : {}),
      },
      select: {
        title: true,
        startAt: true,
        subject: { select: { name: true } },
        class: { select: { name: true } },
        targetClasses: { select: { class: { select: { name: true } } } },
      },
    });
    if (!exam) {
      return privateJson("Ujian tidak ditemukan atau tidak termasuk mapel yang dapat diakses.", 404);
    }

    const attempts = await prisma.examAttempt.findMany({
      where: {
        examinationId: examId,
        status: { in: ["SUBMITTED", "GRADED"] },
        resultsClearedAt: null,
      },
      orderBy: [
        { student: { user: { fullName: "asc" } } },
        { submittedAt: "asc" },
      ],
      select: {
        submittedAt: true,
        student: {
          select: {
            nisn: true,
            seatNumber: true,
            class: { select: { name: true } },
            user: { select: { fullName: true } },
          },
        },
        result: {
          select: { percentage: true, isPassed: true, isPublished: true },
        },
      },
    });

    const targetClassNames = exam.targetClasses.map(({ class: targetClass }) => targetClass.name);
    const classLabel = targetClassNames.length
      ? [...new Set(targetClassNames)].join(", ")
      : exam.class?.name ?? "Semua kelas";
    const rows = attempts.length
      ? attempts.map((attempt, index) => {
          const result = attempt.result;
          const score = result
            ? `${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(result.percentage)} / 100`
            : "Belum dinilai";
          const status = result
            ? `${result.percentage >= PASSING_SCORE ? "Lulus" : "Tidak lulus"} · ${result.isPublished ? "Diumumkan" : "Belum diumumkan"}`
            : "Menunggu penilaian";
          return `<tr><td>${index + 1}</td><td>${escapeHtml(attempt.student.user.fullName)}</td><td>${escapeHtml(attempt.student.nisn ?? "—")}</td><td>${escapeHtml(attempt.student.class.name)}</td><td>${escapeHtml(formatDate(attempt.submittedAt))}</td><td>${escapeHtml(score)}</td><td>${escapeHtml(status)}</td></tr>`;
        }).join("")
      : `<tr><td colspan="7" class="empty">Belum ada siswa yang mengumpulkan ujian ini.</td></tr>`;

    const html = `<!doctype html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="id">
<head><meta charset="utf-8"><title>Hasil ${escapeHtml(exam.title)}</title>
<style>
@page { size: landscape; margin: 1.5cm; }
body { font-family: Arial, sans-serif; color: #172033; font-size: 10pt; }
h1 { color: #174a78; font-size: 20pt; margin-bottom: 6pt; }
.meta { margin: 3pt 0; }
table { border-collapse: collapse; width: 100%; margin-top: 18pt; }
th { background: #174a78; color: #fff; text-align: left; }
th, td { border: 1px solid #b8c4ce; padding: 7pt; vertical-align: top; }
tr:nth-child(even) td { background: #f4f7fa; }
.empty { text-align: center; color: #64748b; padding: 18pt; }
.foot { margin-top: 14pt; color: #64748b; font-size: 9pt; }
</style></head><body>
<h1>Hasil Ujian</h1>
<p class="meta"><strong>Ujian:</strong> ${escapeHtml(exam.title)}</p>
<p class="meta"><strong>Mata pelajaran:</strong> ${escapeHtml(exam.subject.name)}</p>
<p class="meta"><strong>Kelas:</strong> ${escapeHtml(classLabel)}</p>
<p class="meta"><strong>Jadwal:</strong> ${escapeHtml(formatDate(exam.startAt))} WIB</p>
<p class="meta"><strong>Jumlah siswa mengumpulkan:</strong> ${attempts.length}</p>
<table><thead><tr><th>No.</th><th>Nama siswa</th><th>NISN</th><th>Kelas</th><th>Dikumpulkan</th><th>Nilai</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table>
<p class="foot">Dokumen dibuat dari EduTest pada ${escapeHtml(formatDate(new Date()))} WIB.</p>
</body></html>`;
    if (attempts.length > 0) {
      await prisma.examination.updateMany({
        where: { id: examId },
        data: { resultsExportedAt: new Date() },
      });
    }
    const filename = `hasil-${filenameSlug(exam.title)}.doc`;
    return new Response(`\ufeff${html}`, {
      headers: {
        "Content-Type": "application/msword; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store, private",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[ExamResultsExport] Gagal membuat dokumen hasil ujian:", error);
    return privateJson("Dokumen hasil ujian belum dapat dibuat.", 500);
  }
}
