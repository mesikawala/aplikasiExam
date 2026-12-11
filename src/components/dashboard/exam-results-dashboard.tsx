"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, ArrowRight, ClipboardCheck, Download, Loader2, Megaphone, SearchCheck, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { ExamAttemptReviewData, ExamResultsDashboardData, ExamResultAttempt } from "@/types/exam-results";
import type { UserRole } from "@/types/auth";
import { VirtualizedQuestionReview } from "@/components/dashboard/virtualized-question-review";

interface Props { data: ExamResultsDashboardData; role: Extract<UserRole, "ADMIN" | "TEACHER"> }

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(value));
}

export function ExamResultsDashboard({ data, role }: Props) {
  const router = useRouter();
  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(null);
  const [reviewData, setReviewData] = useState<ExamAttemptReviewData | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deletingResults, setDeletingResults] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const selectedAttempt = useMemo(
    () => data.attempts.find((attempt) => attempt.id === selectedAttemptId) ?? null,
    [data.attempts, selectedAttemptId]
  );
  const publishedCount = data.publishedCount;
  const pendingPublishCount = Math.max(0, data.totalCount - publishedCount);

  useEffect(() => {
    if (!selectedAttemptId) {
      setReviewData(null);
      setReviewError(null);
      setReviewLoading(false);
      return;
    }

    const controller = new AbortController();
    setReviewData(null);
    setReviewError(null);
    setReviewLoading(true);
    void fetch(`/api/exam-results?attemptId=${encodeURIComponent(selectedAttemptId)}`, {
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok || !payload.success) throw new Error(payload.message ?? "Detail jawaban belum dapat dimuat.");
        setReviewData({ questions: payload.questions, answers: payload.answers });
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setReviewError(cause instanceof Error ? cause.message : "Detail jawaban belum dapat dimuat.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setReviewLoading(false);
      });

    return () => controller.abort();
  }, [selectedAttemptId]);

  function navigate(subjectId: string, examId?: string, page = 1, examPage = data.examListPage) {
    const params = new URLSearchParams();
    if (subjectId) params.set("subject", subjectId);
    if (examId) params.set("exam", examId);
    if (page > 1) params.set("page", String(page));
    if (examPage > 1) params.set("examPage", String(examPage));
    router.push(`${role === "ADMIN" ? "/admin" : "/guru"}/hasil-ujian${params.size ? `?${params}` : ""}`);
  }

  async function updateResult(payload: Record<string, string | boolean>) {
    setWorking(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/exam-results", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message ?? "Perubahan gagal disimpan.");
      if (payload.action === "correct" && typeof payload.answerId === "string" && typeof payload.isCorrect === "boolean") {
        setReviewData((current) => {
          if (!current) return current;
          const answer = current.answers.find((item) => item.id === payload.answerId);
          const question = answer && current.questions.find((item) => item.id === answer.questionId);
          return {
            ...current,
            answers: current.answers.map((item) => item.id === payload.answerId
              ? { ...item, isCorrect: payload.isCorrect as boolean, pointsEarned: payload.isCorrect ? (question?.points ?? 0) : 0, gradedByTeacher: true }
              : item),
          };
        });
      }
      setNotice(result.message ?? "Perubahan tersimpan.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Perubahan gagal disimpan.");
    } finally {
      setWorking(false);
    }
  }

  async function downloadResultsWord() {
    if (!data.selectedExam) return;
    setExporting(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(
        `/api/exam-results/export?examId=${encodeURIComponent(data.selectedExam.id)}`,
        { credentials: "same-origin", cache: "no-store" }
      );
      if (!response.ok) {
        const payload = await response.json();
        throw new Error(payload.message ?? "Dokumen hasil belum dapat diunduh.");
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const disposition = response.headers.get("content-disposition") ?? "";
      const filename = disposition.match(/filename="?([^";]+)"?/i)?.[1];
      link.href = objectUrl;
      link.download = filename ?? "hasil-ujian.doc";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setNotice("Hasil ujian berhasil diunduh. Penghapusan tersedia setelah 3 hari sejak ujian.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Dokumen hasil belum dapat diunduh.");
    } finally {
      setExporting(false);
    }
  }

  async function deleteSelectedResults() {
    if (!data.selectedExam) return;
    setDeletingResults(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/exam-results/cleanup", {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ examId: data.selectedExam.id }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.message ?? "Hasil ujian belum dapat dihapus.");
      }
      setNotice(payload.message ?? "Hasil dan jawaban siswa berhasil dihapus.");
      setDeleteDialogOpen(false);
      setSelectedAttemptId(null);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Hasil ujian belum dapat dihapus.");
    } finally {
      setDeletingResults(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl">Hasil Ujian</h1>
          <p className="text-sm text-slate-600">Periksa jawaban, sesuaikan koreksi, lalu umumkan nilai kepada siswa.</p>
        </div>
        {data.subjects.length > 0 && (
          <label className="w-full space-y-1 text-sm text-slate-700 sm:max-w-sm">
            <span>Pilih mata pelajaran</span>
            <select
              value={data.selectedSubjectId ?? ""}
              onChange={(event) => navigate(event.target.value, undefined, 1, 1)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#174a78] focus:ring-2 focus:ring-[#174a78]/15"
            >
              {data.subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
            </select>
          </label>
        )}
      </header>

      {data.source === "error" && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> Hasil ujian belum dapat dimuat dari database.
        </div>
      )}
      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</div>}
      {notice && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</div>}

      {data.subjects.length > 0 && (
        <section aria-label="Daftar ujian berdasarkan tingkat" className="space-y-4">
          {([10, 11, 12] as const).map((gradeLevel) => {
            const exams = data.exams.filter((exam) => exam.gradeLevel === gradeLevel);
            if (exams.length === 0) return null;
            const gradeName = gradeLevel === 10 ? "Kelas X" : gradeLevel === 11 ? "Kelas XI" : "Kelas XII";
            return <div key={gradeLevel} className="space-y-2">
              <h2 className="text-sm font-semibold text-slate-800">{gradeName}</h2>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {exams.map((exam) => <button
                  key={exam.id}
                  type="button"
                  aria-pressed={data.selectedExam?.id === exam.id}
                  onClick={() => navigate(exam.subjectId, exam.id, 1, data.examListPage)}
                  className={`rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#174a78]/30 ${data.selectedExam?.id === exam.id ? "border-[#174a78] bg-[#174a78]/5" : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"}`}
                >
                  <span className="block truncate font-medium text-slate-900">{exam.title}</span>
                  <span className="mt-1 block text-sm text-slate-600">{exam.className}</span>
                  <span className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500"><span>{formatDate(exam.startAt)}</span><span>{exam.questionCount} soal</span></span>
                  {exam.resultsExportedAt && <span className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${exam.canDeleteResults ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{exam.canDeleteResults ? "Unduhan · siap dihapus" : "Sudah diunduh"}</span>}
                </button>)}
              </div>
            </div>;
          })}
          {data.exams.some((exam) => exam.gradeLevel === null || ![10, 11, 12].includes(exam.gradeLevel)) && <div className="space-y-2">
            <h2 className="text-sm font-semibold text-slate-800">Tingkat lainnya</h2>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{data.exams.filter((exam) => exam.gradeLevel === null || ![10, 11, 12].includes(exam.gradeLevel)).map((exam) => <button key={exam.id} type="button" aria-pressed={data.selectedExam?.id === exam.id} onClick={() => navigate(exam.subjectId, exam.id)} className={`rounded-xl border p-4 text-left ${data.selectedExam?.id === exam.id ? "border-[#174a78] bg-[#174a78]/5" : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"}`}><span className="block truncate font-medium text-slate-900">{exam.title}</span><span className="mt-1 block text-sm text-slate-600">{exam.className}</span><span className="mt-3 block text-xs text-slate-500">{formatDate(exam.startAt)} · {exam.questionCount} soal</span></button>)}</div>
          </div>}
          {data.exams.length === 0 && <Card className="shadow-none"><CardContent className="py-8 text-center text-sm text-slate-500">Belum ada ujian untuk mata pelajaran ini.</CardContent></Card>}
          {data.examListPageCount > 1 && <div className="flex items-center justify-between text-sm"><span className="text-slate-500">Daftar ujian · Halaman {data.examListPage} dari {data.examListPageCount}</span><div className="flex gap-2"><Button variant="outline" size="sm" disabled={data.examListPage <= 1} onClick={() => navigate(data.selectedSubjectId!, undefined, 1, data.examListPage - 1)}><ArrowLeft className="h-4 w-4" />Sebelumnya</Button><Button variant="outline" size="sm" disabled={data.examListPage >= data.examListPageCount} onClick={() => navigate(data.selectedSubjectId!, undefined, 1, data.examListPage + 1)}>Berikutnya<ArrowRight className="h-4 w-4" /></Button></div></div>}
        </section>
      )}

      {data.selectedExam ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Card className="shadow-none"><CardContent className="p-4"><p className="text-xs text-slate-500">Siswa mengumpulkan</p><p className="mt-1 text-2xl font-semibold text-slate-900">{data.totalCount}</p><p className="mt-1 text-xs text-slate-500">{data.selectedExam.className} · {data.selectedExam.questionCount} soal</p></CardContent></Card>
            <Card className="shadow-none"><CardContent className="p-4"><p className="text-xs text-slate-500">Nilai diumumkan</p><p className="mt-1 text-2xl font-semibold text-slate-900">{publishedCount}</p><p className="mt-1 text-xs text-slate-500">Dapat dilihat siswa</p></CardContent></Card>
            <Card className="shadow-none"><CardContent className="p-4"><p className="text-xs text-slate-500">Menunggu diumumkan</p><p className="mt-1 text-2xl font-semibold text-slate-900">{Math.max(0, data.totalCount - publishedCount)}</p><p className="mt-1 text-xs text-slate-500">Termasuk hasil yang belum siap</p></CardContent></Card>
          </div>

          <Card className="overflow-hidden shadow-none">
            <CardHeader className="flex flex-col gap-3 border-b border-slate-200 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <CardTitle>{data.selectedExam.title}</CardTitle>
                <CardDescription>{data.selectedExam.subjectName} · {data.selectedExam.className} · Dimulai {formatDate(data.selectedExam.startAt)}</CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="shrink-0" onClick={() => void downloadResultsWord()} disabled={exporting || data.totalCount === 0}>
                {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : (
                  <Download className="h-4 w-4" />
                )}
                {exporting ? "Menyiapkan…" : "Cetak hasil Word"}
              </Button>
              {data.selectedExam.canDeleteResults && data.totalCount > 0 && (
                <Button variant="destructive" className="shrink-0" onClick={() => setDeleteDialogOpen(true)}>
                  <Trash2 className="h-4 w-4" />
                  Hapus hasil
                </Button>
              )}
              </div>
            </CardHeader>
            {data.selectedExam.resultsExportedAt && !data.selectedExam.canDeleteResults && (
              <p className="border-b border-slate-200 bg-slate-50 px-6 py-2 text-xs text-slate-600">
                Hasil sudah diunduh. Penghapusan tersedia setelah 3 hari sejak ujian berlangsung.
              </p>
            )}
            {!data.selectedExam.resultsExportedAt && data.totalCount > 0 && (
              <p className="border-b border-slate-200 bg-slate-50 px-6 py-2 text-xs text-slate-600">
                Unduh hasil Word terlebih dahulu. Penghapusan tersedia setelah 3 hari sejak ujian berlangsung.
              </p>
            )}
            {data.attempts.length === 0 ? (
              <CardContent className="flex min-h-48 flex-col items-center justify-center gap-2 text-center">
                <ClipboardCheck className="h-6 w-6 text-slate-400" />
                <p className="font-medium text-slate-800">Belum ada jawaban masuk</p>
                <p className="text-sm text-slate-500">Hasil akan muncul setelah siswa mengumpulkan ujian.</p>
              </CardContent>
            ) : (
              <>
                <div className="divide-y divide-slate-200 md:hidden">
                {data.attempts.map((attempt) => <ResultCard key={attempt.id} attempt={attempt} onReview={() => setSelectedAttemptId(attempt.id)} onPublish={() => void updateResult({ action: "publish", attemptId: attempt.id })} working={working} />)}
                </div>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full table-fixed text-left text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-600"><tr><th className="w-[32%] px-4 py-3 font-medium">Siswa</th><th className="w-[20%] px-4 py-3 font-medium">Dikumpulkan</th><th className="w-[15%] px-4 py-3 font-medium">Nilai</th><th className="w-[16%] px-4 py-3 font-medium">Status</th><th className="w-[17%] px-4 py-3 font-medium">Aksi</th></tr></thead>
                    <tbody className="divide-y divide-slate-200">
                      {data.attempts.map((attempt) => <tr key={attempt.id}>
                        <td className="px-4 py-3"><p className="truncate font-medium text-slate-900">{attempt.student.name}</p><p className="mt-0.5 truncate text-xs text-slate-500">NISN {attempt.student.nisn ?? "—"} · {attempt.student.className}</p></td>
                        <td className="px-4 py-3 text-xs text-slate-600">{formatDate(attempt.submittedAt)}</td>
                        <td className="px-4 py-3 font-medium text-slate-900">{attempt.result ? `${Math.round(attempt.result.percentage)} / 100` : "—"}</td>
                        <td className="px-4 py-3"><ResultStatus attempt={attempt} /></td>
                        <td className="px-4 py-3"><div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => setSelectedAttemptId(attempt.id)}>Periksa</Button>{attempt.result && !attempt.result.isPublished && <Button size="sm" onClick={() => void updateResult({ action: "publish", attemptId: attempt.id })} disabled={working}><Megaphone className="h-3.5 w-3.5" />Umumkan</Button>}</div></td>
                      </tr>)}
                    </tbody>
                  </table>
                </div>
                {data.pageCount > 1 && <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm"><span className="text-slate-500">Halaman {data.page} dari {data.pageCount}</span><div className="flex gap-2"><Button variant="outline" size="sm" disabled={data.page <= 1} onClick={() => navigate(data.selectedExam!.subjectId, data.selectedExam!.id, data.page - 1)}><ArrowLeft className="h-4 w-4" />Sebelumnya</Button><Button variant="outline" size="sm" disabled={data.page >= data.pageCount} onClick={() => navigate(data.selectedExam!.subjectId, data.selectedExam!.id, data.page + 1)}>Berikutnya<ArrowRight className="h-4 w-4" /></Button></div></div>}
              </>
            )}
          </Card>
          {pendingPublishCount > 0 && <p className="text-xs text-slate-500">{pendingPublishCount} hasil belum diumumkan. Publikasi dilakukan per siswa setelah ditinjau.</p>}
        </>
      ) : data.source === "supabase" ? (
        <Card className="shadow-none"><CardContent className="flex min-h-52 flex-col items-center justify-center gap-2 text-center"><SearchCheck className="h-6 w-6 text-slate-400" /><p className="font-medium text-slate-800">{data.exams.length ? "Pilih ujian untuk melihat hasil siswa" : role === "TEACHER" ? "Belum ada ujian dari mapel yang ditugaskan" : "Belum ada ujian untuk ditinjau"}</p><p className="max-w-md text-sm text-slate-500">{data.exams.length ? "Pilih salah satu ujian di atas untuk memeriksa jawaban dan nilai." : "Ujian terbitan akan muncul di sini setelah siswa mengumpulkan jawaban."}</p></CardContent></Card>
      ) : null}

      <Dialog open={Boolean(selectedAttempt)} onOpenChange={(open) => { if (!open) setSelectedAttemptId(null); }}>
        <DialogContent className="flex max-h-[90vh] max-w-2xl flex-col overflow-hidden">
          {selectedAttempt && data.selectedExam && <>
            <DialogHeader>
              <DialogTitle>Periksa jawaban siswa</DialogTitle>
              <DialogDescription>{selectedAttempt.student.name} · NISN {selectedAttempt.student.nisn ?? "—"} · {data.selectedExam.title}</DialogDescription>
            </DialogHeader>
            {reviewLoading ? <div role="status" className="flex min-h-40 items-center justify-center text-sm text-slate-500">Memuat soal dan jawaban siswa…</div>
              : reviewError ? <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{reviewError}</div>
              : reviewData ? <VirtualizedQuestionReview attemptId={selectedAttempt.id} questions={reviewData.questions} answers={reviewData.answers} working={working} onCorrect={(attemptId, answerId, isCorrect) => void updateResult({ action: "correct", attemptId, answerId, isCorrect })} />
              : null}
            <DialogFooter><Button variant="outline" onClick={() => setSelectedAttemptId(null)}>Tutup</Button></DialogFooter>
          </>}
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={(open) => { if (!deletingResults) setDeleteDialogOpen(open); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Hapus hasil ujian ini?</DialogTitle>
            <DialogDescription>
              Nilai dan jawaban dari {data.totalCount} siswa akan dihapus. Data ujian, catatan percobaan, dan riwayat pelanggaran tetap tersimpan. Tindakan ini tidak dapat dibatalkan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deletingResults}>Batal</Button>
            <Button variant="destructive" onClick={() => void deleteSelectedResults()} disabled={deletingResults}>
              {deletingResults ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Hapus hasil
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ResultStatus({ attempt }: { attempt: ExamResultAttempt }) {
  if (!attempt.result) return <Badge variant="outline">Belum dinilai</Badge>;
  return <Badge variant={attempt.result.isPublished ? "success" : "secondary"}>{attempt.result.isPublished ? "Diumumkan" : "Menunggu publikasi"}</Badge>;
}

function ResultCard({ attempt, onReview, onPublish, working }: { attempt: ExamResultAttempt; onReview: () => void; onPublish: () => void; working: boolean }) {
  return <article className="space-y-3 p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate text-sm font-medium text-slate-900">{attempt.student.name}</p><p className="mt-1 text-xs text-slate-500">NISN {attempt.student.nisn ?? "—"} · {attempt.student.className}</p></div><ResultStatus attempt={attempt} /></div><div className="flex items-end justify-between gap-3"><div><p className="text-xs text-slate-500">Nilai</p><p className="font-semibold text-slate-900">{attempt.result ? `${Math.round(attempt.result.percentage)} / 100` : "—"}</p><p className="mt-1 text-xs text-slate-500">Dikumpulkan {formatDate(attempt.submittedAt)}</p></div><div className="flex gap-2"><Button size="sm" variant="outline" onClick={onReview}>Periksa</Button>{attempt.result && !attempt.result.isPublished && <Button size="sm" onClick={onPublish} disabled={working}><Megaphone className="h-3.5 w-3.5" />Umumkan</Button>}</div></div></article>;
}
