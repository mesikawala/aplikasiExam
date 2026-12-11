"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { SchoolScheduleData } from "@/lib/schedule/types";

interface SchedulePreview extends SchoolScheduleData {
  sourceFileName: string;
}

export function AdminScheduleUpload({ hasCurrentSchedule }: { hasCurrentSchedule: boolean }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<SchedulePreview | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const readSchedule = async () => {
    if (!file) {
      setError("Pilih dokumen jadwal dalam format .docx terlebih dahulu.");
      return;
    }
    setError(null);
    setMessage(null);
    setPreview(null);
    setIsReading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/admin/schedule/preview", { method: "POST", body: formData, credentials: "same-origin" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message ?? "Dokumen jadwal tidak dapat dibaca.");
      setPreview({ ...result.schedule, sourceFileName: result.sourceFileName });
    } catch (readError) {
      setError(readError instanceof Error ? readError.message : "Koneksi bermasalah. Coba lagi.");
    } finally {
      setIsReading(false);
    }
  };

  const saveSchedule = async () => {
    if (!preview) return;
    setError(null);
    setMessage(null);
    setIsSaving(true);
    try {
      const response = await fetch("/api/admin/schedule", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(preview),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message ?? "Jadwal tidak dapat disimpan.");
      setMessage("Jadwal berhasil diperbarui dan akan tampil untuk admin serta siswa.");
      setPreview(null);
      setFile(null);
      router.refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Koneksi bermasalah. Coba lagi.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card className="border-slate-200 shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base"><FileUp className="h-4 w-4 text-[#174a78]" />Unggah jadwal dari Word</CardTitle>
        <CardDescription>Unggah jadwal .docx dengan format tabel yang berbeda. Sistem mengenali judul kolom dan merapikan hari/tanggal, waktu, mata pelajaran, kelas, serta pengawas ke tampilan jadwal.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="file"
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(event) => { setFile(event.target.files?.[0] ?? null); setPreview(null); setError(null); setMessage(null); }}
            className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1 file:text-sm file:font-medium file:text-slate-700"
          />
          <Button type="button" variant="outline" onClick={() => void readSchedule()} disabled={!file || isReading || isSaving}>
            {isReading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {isReading ? "Membaca…" : "Baca dan pratinjau"}
          </Button>
        </div>
        <p className="text-xs text-slate-500">Judul kolom boleh berbeda atau terpisah, tetapi perlu mencantumkan hari/tanggal, waktu, dan mata pelajaran. Periksa hasilnya di pratinjau sebelum diterapkan. Maksimal 4 MB.</p>
        {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        {message && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{message}</p>}
        {preview && (
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:p-4">
            <div>
              <p className="font-medium text-slate-900">Pratinjau jadwal</p>
              <p className="mt-1 text-sm text-slate-600">{preview.sourceFileName} · {preview.rows.length} sesi · {preview.dateRange}</p>
            </div>
            <div className="max-h-64 overflow-auto rounded-md border border-slate-200 bg-white">
              <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                <thead className="sticky top-0 bg-slate-100 text-slate-600"><tr><th className="px-3 py-2">Hari / tanggal</th><th className="px-3 py-2">Waktu</th><th className="px-3 py-2">Mata pelajaran / kelas</th><th className="px-3 py-2">Pengawas terbaca</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {preview.rows.map((row, index) => (
                    <tr key={index}>
                      <td className="px-3 py-2 align-top">{row.day}{row.date ? ` · ${row.date}` : ""}</td>
                      <td className="whitespace-nowrap px-3 py-2 align-top">{row.time}</td>
                      <td className="px-3 py-2 align-top">{row.subjects.map((subject) => `${subject.name}${subject.classes ? ` (${subject.classes})` : ""}`).join("; ")}</td>
                      <td className="px-3 py-2 align-top">{row.supervisors.length ? `${row.supervisors.length} ruang` : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-amber-800">Memilih “Terapkan jadwal” akan mengganti jadwal yang saat ini tampil {hasCurrentSchedule ? "untuk admin dan siswa" : ""}.</p>
            <Button type="button" onClick={() => void saveSchedule()} disabled={isSaving || isReading}>
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSaving ? "Menyimpan…" : "Terapkan jadwal ini"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
