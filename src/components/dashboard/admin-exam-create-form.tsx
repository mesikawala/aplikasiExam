"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileUp, LoaderCircle } from "lucide-react";
import Link from "next/link";
import type { ImportedQuestion } from "@/lib/exams/docx-import";

interface Props {
  academicYearName: string | null;
  semesterLabel: string;
  subjects: Array<{ id: string; name: string }>;
  teachers: Array<{ id: string; name: string }>;
  mode?: "ADMIN" | "TEACHER";
  teacherId?: string;
  examinationId?: string;
  initialExam?: {
    title: string;
    subjectId: string;
    teacherId: string;
    grade: "X" | "XI" | "XII";
    majorCodes: Array<"RPL" | "AKL">;
    startDate: string;
    startTime: string;
    durationMinutes: number;
    questions: QuestionDraft[];
  };
}

type QuestionDraft = ImportedQuestion & { correctLabel: "A" | "B" | "C" | "D" | "E" | null };
type UploadResponse = { success: true; questions: ImportedQuestion[]; count: number } | { success: false; message: string };

const selectClassName = "mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#174a78]";

export function AdminExamCreateForm({
  academicYearName,
  semesterLabel,
  subjects,
  teachers,
  mode = "ADMIN",
  teacherId: assignedTeacherId,
  examinationId,
  initialExam,
}: Props) {
  const router = useRouter();
  const [grade, setGrade] = useState<"" | "X" | "XI" | "XII">(initialExam?.grade ?? "");
  const [majorCodes, setMajorCodes] = useState<Array<"RPL" | "AKL">>(initialExam?.majorCodes ?? []);
  const [questions, setQuestions] = useState<QuestionDraft[]>(initialExam?.questions ?? []);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState(initialExam?.title ?? "");
  const [subjectId, setSubjectId] = useState(initialExam?.subjectId ?? subjects[0]?.id ?? "");
  const [teacherId, setTeacherId] = useState(initialExam?.teacherId ?? assignedTeacherId ?? teachers[0]?.id ?? "");
  const [startDate, setStartDate] = useState(initialExam?.startDate ?? "");
  const [startTime, setStartTime] = useState(initialExam?.startTime ?? "");
  const [durationMinutes, setDurationMinutes] = useState(initialExam?.durationMinutes ?? 60);
  const [busy, setBusy] = useState<"preview" | "save" | null>(null);
  const [message, setMessage] = useState<{ kind: "error" | "success" | "info"; text: string } | null>(null);
  const startAtLocal = startDate && startTime ? `${startDate}T${startTime}` : "";
  const hasValidStartTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(startTime);

  async function previewFile() {
    if (!file) {
      setMessage({ kind: "error", text: "Pilih file DOCX terlebih dahulu." });
      return;
    }
    setBusy("preview");
    setMessage(null);
    const formData = new FormData();
    formData.set("file", file);
    try {
      const response = await fetch("/api/admin/exams/preview", { method: "POST", body: formData });
      const result = (await response.json()) as UploadResponse;
      if (!response.ok || !result.success) throw new Error(result.success ? "File tidak dapat diproses." : result.message);
      setQuestions(result.questions.map((question) => ({ ...question, correctLabel: null })));
      setMessage({
        kind: "success",
        text: examinationId
          ? `${result.count} soal terbaca. Daftar soal lama akan diganti saat perubahan disimpan. Periksa kembali kunci jawaban karena file DOCX tidak memuat kunci.`
          : `${result.count} soal terbaca. Periksa pratinjau sebelum disimpan.`,
      });
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof Error ? error.message : "File tidak dapat dibaca." });
    } finally {
      setBusy(null);
    }
  }

  function updateCorrectLabel(index: number, value: string) {
    const correctLabel = value ? (value as QuestionDraft["correctLabel"]) : null;
    setQuestions((current) => current.map((question, questionIndex) => questionIndex === index ? { ...question, correctLabel } : question));
  }

  function updatePrompt(index: number, prompt: string) {
    setQuestions((current) => current.map((question, questionIndex) => questionIndex === index ? { ...question, prompt } : question));
  }

  function updateOptionContent(index: number, label: QuestionDraft["options"][number]["label"], content: string) {
    setQuestions((current) => current.map((question, questionIndex) => questionIndex === index
      ? { ...question, options: question.options.map((option) => option.label === label ? { ...option, content } : option) }
      : question));
  }

  function toggleMajor(code: "RPL" | "AKL") {
    setMajorCodes((current) => current.includes(code)
      ? current.filter((item) => item !== code)
      : [...current, code]);
  }

  async function saveExam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!questions.length) {
      setMessage({ kind: "error", text: "Unggah dan periksa file soal terlebih dahulu." });
      return;
    }
    if (questions.some((question) => !question.prompt.trim() || question.options.some((option) => !option.content.trim()))) {
      setMessage({ kind: "error", text: "Lengkapi teks soal dan seluruh pilihannya sebelum menyimpan." });
      return;
    }
    if (!subjectId || !teacherId || !grade || majorCodes.length === 0 || !startDate || !hasValidStartTime) {
      setMessage({ kind: "error", text: "Lengkapi mapel, guru, tingkat, minimal satu jurusan, tanggal, dan jam 24 jam (contoh: 14:30)." });
      return;
    }

    setBusy("save");
    setMessage(null);
    try {
      const response = await fetch(examinationId ? `/api/admin/exams/${encodeURIComponent(examinationId)}` : "/api/admin/exams", {
        method: examinationId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          subjectId,
          teacherId,
          grade,
          majorCodes,
          startAtLocal,
          durationMinutes,
          questions,
        }),
      });
      const result = (await response.json()) as { success: boolean; message: string };
      if (!response.ok || !result.success) throw new Error(result.message);
      if (examinationId) {
        setMessage({ kind: "success", text: "Perubahan ujian berhasil disimpan." });
        setBusy(null);
        router.push(mode === "TEACHER" ? "/guru/ujian" : "/admin/ujian");
        router.refresh();
        return;
      }

      form.reset();
      setGrade("");
      setMajorCodes([]);
      setQuestions([]);
      setFile(null);
      setTitle("");
      setSubjectId("");
      setTeacherId(mode === "TEACHER" ? assignedTeacherId ?? "" : "");
      setStartDate("");
      setStartTime("");
      setDurationMinutes(60);
      setMessage({ kind: "success", text: "Ujian tersimpan. Form sudah dibersihkan untuk ujian berikutnya." });
      setBusy(null);
      router.push(mode === "TEACHER" ? "/guru/ujian" : "/admin/ujian");
      router.refresh();
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof Error ? error.message : "Ujian gagal disimpan." });
      setBusy(null);
    }
  }

  const canSave = Boolean(
    academicYearName &&
      subjects.length &&
      (mode === "TEACHER" ? assignedTeacherId : teachers.length)
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      <div className="space-y-3">
        <Link href={mode === "TEACHER" ? "/guru/ujian" : "/admin/ujian"} className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-[#174a78]">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Kembali ke Kelola Ujian
        </Link>
        <div>
            <h1 className="text-3xl font-medium tracking-tight text-slate-900">{examinationId ? "Edit Ujian" : "Tambah Ujian"}</h1>
            <p className="mt-2 text-sm text-slate-600">{examinationId ? "Perbarui informasi dan soal ujian. Anda bisa mengedit soal langsung atau menggantinya dengan file Word." : "Unggah DOCX, periksa soal, lalu tentukan kelas dan waktu ujian."}</p>
        </div>
      </div>

      {!canSave && (
        <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {mode === "TEACHER"
            ? "Pastikan tahun ajaran aktif dan mata pelajaran Anda sudah ditetapkan admin."
            : "Lengkapi data tahun ajaran aktif, mata pelajaran, dan guru sebelum menambah ujian."}
        </div>
      )}

      <form onSubmit={saveExam} className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-lg font-semibold text-slate-900">Informasi ujian</h2>
          <p className="mt-1 text-sm text-slate-600">Pilih tingkat dan jurusan yang menjadi peserta ujian.</p>
          <p className="mt-3 text-xs font-medium text-slate-500">
            Periode saat ini: {semesterLabel}{academicYearName ? ` · ${academicYearName}` : ""}
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              Nama ujian
              <input required minLength={3} maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Contoh: Ujian Produk Kreatif XI" className={selectClassName} />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Mata pelajaran
              <select required value={subjectId} onChange={(event) => setSubjectId(event.target.value)} className={selectClassName}>
                <option value="">Pilih mata pelajaran</option>
                {subjects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            {mode === "TEACHER" ? (
              <div className="text-sm font-medium text-slate-700">
                Guru mata pelajaran
                <p className="mt-1 flex h-10 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal text-slate-700">
                  Ujian ini akan tercatat atas nama Anda.
                </p>
              </div>
            ) : (
              <label className="text-sm font-medium text-slate-700">
                Guru mata pelajaran
                <select required value={teacherId} onChange={(event) => setTeacherId(event.target.value)} className={selectClassName}>
                  <option value="">Pilih guru</option>
                  {teachers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
            )}
            <label className="text-sm font-medium text-slate-700">
              Tingkat
              <select required value={grade} onChange={(event) => setGrade(event.target.value as "" | "X" | "XI" | "XII")} className={selectClassName}>
                <option value="">Pilih tingkat</option><option value="X">Kelas X</option><option value="XI">Kelas XI</option><option value="XII">Kelas XII</option>
              </select>
              <span className="mt-1 block text-xs font-normal text-slate-500">Ujian ini ditujukan untuk semua siswa di tingkat dan jurusan tersebut.</span>
            </label>
            <fieldset className="text-sm font-medium text-slate-700">
              <legend>Jurusan</legend>
              <div className="mt-1 flex min-h-10 flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border border-slate-300 bg-white px-3 py-2">
                {([['RPL', 'Rekayasa Perangkat Lunak'], ['AKL', 'Akuntansi & Keuangan Lembaga']] as const).map(([code, name]) => (
                  <label key={code} className="inline-flex cursor-pointer items-center gap-2 font-normal">
                    <input type="checkbox" checked={majorCodes.includes(code)} onChange={() => toggleMajor(code)} className="size-4 accent-[#174a78]" />
                    {name}
                  </label>
                ))}
              </div>
              <span className="mt-1 block text-xs font-normal text-slate-500">Pilih satu atau beberapa jurusan pada tingkat yang sama.</span>
            </fieldset>
            <label className="text-sm font-medium text-slate-700">
              Tanggal mulai
              <input required lang="id" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className={selectClassName} />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Jam mulai (24 jam)
              <input
                required
                lang="id"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={5}
                pattern="([01][0-9]|2[0-3]):[0-5][0-9]"
                placeholder="14:30"
                aria-label="Jam mulai format 24 jam"
                aria-invalid={Boolean(startTime) && !hasValidStartTime}
                value={startTime}
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, "").slice(0, 4);
                  setStartTime(digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits);
                }}
                className={selectClassName}
              />
              <span className="mt-1 block text-xs font-normal text-slate-500">Contoh: 07:30 atau 14:30</span>
            </label>
            <label className="text-sm font-medium text-slate-700">
              Durasi
              <select value={durationMinutes} onChange={(event) => setDurationMinutes(Number(event.target.value))} className={selectClassName}>
                {[30, 45, 60, 90, 120, 150, 180, 240].map((minute) => <option key={minute} value={minute}>{minute} menit</option>)}
              </select>
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-lg font-semibold text-slate-900">{examinationId ? "Soal dan jawaban" : "File soal"}</h2>
          <p className="mt-1 text-sm text-slate-600">{examinationId ? "Edit teks soal dan pilihan langsung, atau unggah DOCX untuk mengganti daftar soal." : "Format yang dibaca: soal bernomor dengan empat atau lima pilihan (A–E), mengikuti isi file."}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <label className="text-sm font-medium text-slate-700">
              Dokumen DOCX
              <input type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => { setFile(event.target.files?.[0] ?? null); setMessage(null); }} className="mt-1 block min-h-10 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1 file:text-sm file:font-medium file:text-slate-700" />
            </label>
            <button type="button" onClick={previewFile} disabled={!file || busy !== null} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60">
              {busy === "preview" ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <FileUp className="h-4 w-4" aria-hidden="true" />}
              Baca dan pratinjau
            </button>
          </div>
          {examinationId && <p className="mt-2 text-xs text-slate-500">Soal yang sekarang tetap ada sampai Anda membaca file baru dan menyimpan perubahan.</p>}
          {message && <p role={message.kind === "error" ? "alert" : "status"} className={`mt-4 rounded-lg px-3 py-2 text-sm ${message.kind === "error" ? "bg-red-50 text-red-800" : message.kind === "success" ? "bg-emerald-50 text-emerald-800" : "bg-slate-50 text-slate-700"}`}>{message.text}</p>}

          {questions.length > 0 && (
            <div className="mt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div><h3 className="font-medium text-slate-900">Periksa dan edit {questions.length} soal</h3><p className="mt-1 text-xs text-slate-500">Klik kolom soal atau pilihan untuk memperbaiki teks. Kunci jawaban dipilih terpisah dan boleh dikosongkan untuk draf.</p></div>
              </div>
              <div className="max-h-[32rem] space-y-3 overflow-auto pr-1">
                {questions.map((question, index) => (
                  <article key={index} className="rounded-lg border border-slate-200 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <label className="min-w-0 flex-1 text-xs font-medium text-slate-600">
                        Soal {index + 1}
                        <textarea
                          required
                          minLength={1}
                          maxLength={10_000}
                          rows={2}
                          aria-label={`Teks soal ${index + 1}`}
                          value={question.prompt}
                          onChange={(event) => updatePrompt(index, event.target.value)}
                          className="mt-1 w-full resize-y rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium leading-6 text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#174a78]"
                        />
                      </label>
                      <label className="shrink-0 text-xs font-medium text-slate-600">
                        Kunci (opsional)
                        <select value={question.correctLabel ?? ""} onChange={(event) => updateCorrectLabel(index, event.target.value)} className="mt-1 h-9 min-w-36 rounded-md border border-slate-300 bg-white px-2 text-sm">
                          <option value="">Belum dipilih</option>{question.options.map((option) => <option key={option.label} value={option.label}>{option.label}</option>)}
                        </select>
                      </label>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {question.options.map((option) => (
                        <label key={option.label} className="text-xs font-medium text-slate-600">
                          Pilihan {option.label}
                          <textarea
                            required
                            minLength={1}
                            maxLength={5_000}
                            rows={2}
                            aria-label={`Pilihan ${option.label} soal ${index + 1}`}
                            value={option.content}
                            onChange={(event) => updateOptionContent(index, option.label, event.target.value)}
                            className="mt-1 w-full resize-y rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#174a78]"
                          />
                        </label>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link href={mode === "TEACHER" ? "/guru/ujian" : "/admin/ujian"} className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50">Batal</Link>
          <button type="submit" disabled={!canSave || !questions.length || busy !== null} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#174a78] px-5 text-sm font-medium text-white hover:bg-[#123d64] disabled:cursor-not-allowed disabled:opacity-50">
            {busy === "save" && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {examinationId ? "Simpan Perubahan" : "Simpan sebagai draf"}
          </button>
        </div>
      </form>
    </div>
  );
}
