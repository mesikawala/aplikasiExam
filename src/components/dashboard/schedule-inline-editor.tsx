"use client";

import { useState } from "react";
import { Loader2, Plus, Save, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SchoolScheduleData, ScheduleRow } from "@/lib/schedule/types";

interface EditableScheduleRow {
  day: string;
  date: string;
  time: string;
  subjects: string;
  supervisors: string;
}

function toEditableRows(rows: ScheduleRow[]): EditableScheduleRow[] {
  return rows.map((row) => ({
    day: row.day,
    date: row.date,
    time: row.time,
    subjects: row.subjects.map((subject) => `${subject.name}${subject.classes ? ` | ${subject.classes}` : ""}`).join("\n"),
    supervisors: row.supervisors.map((supervisor) => `${supervisor.room} | ${supervisor.teacher}`).join("\n"),
  }));
}

function parseSubjects(value: string) {
  return value.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
    const [name = "", classes = ""] = line.split("|", 2).map((part) => part.trim());
    return { name, ...(classes ? { classes } : {}) };
  });
}

function parseSupervisors(value: string) {
  return value.split("\n").map((line) => line.trim()).filter(Boolean).map((line, index) => {
    const [roomOrName = "", teacherPart = ""] = line.split("|", 2).map((part) => part.trim());
    const roomMatch = roomOrName.match(/(?:ruang\s*)?(\d+)/i);
    return { room: roomMatch ? Number(roomMatch[1]) : index + 1, teacher: teacherPart || roomOrName };
  });
}

function normalizeTime(value: string): string {
  return value
    .trim()
    .replace(/\bWIB\b/gi, "")
    .replace(/[.]/g, ":")
    .replace(/\s*(?:[-–—]|s\.?\s*d\.?|s\/d|sampai|hingga|to)\s*/i, "–")
    .trim();
}

export function ScheduleInlineEditor({
  schedule,
  onCancel,
  onSaved,
}: {
  schedule: SchoolScheduleData;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(schedule.title);
  const [dateRange, setDateRange] = useState(schedule.dateRange);
  const [rows, setRows] = useState(() => toEditableRows(schedule.rows));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateRow = (index: number, changes: Partial<EditableScheduleRow>) => {
    setRows((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, ...changes } : row));
  };

  const save = async () => {
    setError(null);
    setIsSaving(true);
    try {
      const normalizedRows = rows.map((row) => {
        const subjects = parseSubjects(row.subjects);
        return {
          day: row.day.trim(),
          date: row.date.trim(),
          time: normalizeTime(row.time),
          subjects,
          supervisors: parseSupervisors(row.supervisors),
          ...(subjects.length === 1 && /^istirahat$/i.test(subjects[0].name) ? { isBreak: true } : {}),
        };
      });
      const response = await fetch("/api/admin/schedule", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          dateRange: dateRange.trim(),
          sourceFileName: schedule.sourceFileName || "Edit langsung",
          rows: normalizedRows,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message ?? "Perubahan jadwal gagal disimpan.");
      onSaved();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Koneksi bermasalah. Coba simpan lagi.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="space-y-4 rounded-xl border border-blue-200 bg-blue-50/40 p-4 sm:p-5" aria-label="Edit jadwal ujian">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Edit jadwal ujian</h2>
          <p className="mt-1 text-sm text-slate-600">Ubah baris jadwal langsung. Mapel: satu per baris, tambahkan <span className="font-medium">| Kelas</span> bila perlu. Pengawas: satu per baris dengan format <span className="font-medium">Ruang | Nama guru</span>.</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onCancel} disabled={isSaving}>
          <X className="h-4 w-4" /> Batal
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-xs font-medium text-slate-600">Judul jadwal
          <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-[#174a78] focus:ring-2 focus:ring-[#174a78]/15" />
        </label>
        <label className="grid gap-1 text-xs font-medium text-slate-600">Rentang tanggal
          <input value={dateRange} onChange={(event) => setDateRange(event.target.value)} maxLength={160} className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-[#174a78] focus:ring-2 focus:ring-[#174a78]/15" />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-slate-800">{rows.length} sesi jadwal</p>
        <Button type="button" variant="outline" size="sm" onClick={() => setRows((current) => [...current, { day: "", date: "", time: "07:30–08:30", subjects: "", supervisors: "" }])} disabled={isSaving}>
          <Plus className="h-4 w-4" /> Tambah sesi
        </Button>
      </div>

      <div className="max-h-[65vh] space-y-2 overflow-y-auto pr-1">
        {rows.map((row, index) => (
          <details key={index} open={index === 0} className="group rounded-lg border border-slate-200 bg-white">
            <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-3 py-3 text-sm font-medium text-slate-800 [&::-webkit-details-marker]:hidden">
              <span>{row.day || "Hari belum diisi"}{row.date ? ` · ${row.date}` : ""} · {row.time || "Waktu belum diisi"}</span>
              <span className="text-xs font-normal text-slate-500">Sesi {index + 1} · klik untuk edit</span>
            </summary>
            <div className="grid gap-3 border-t border-slate-100 p-3 md:grid-cols-2">
              <label className="grid gap-1 text-xs font-medium text-slate-600">Hari
                <input value={row.day} onChange={(event) => updateRow(index, { day: event.target.value })} maxLength={24} placeholder="Senin" className="h-9 rounded-md border border-slate-300 px-2.5 text-sm font-normal text-slate-900 outline-none focus:border-[#174a78]" />
              </label>
              <label className="grid gap-1 text-xs font-medium text-slate-600">Tanggal / keterangan
                <input value={row.date} onChange={(event) => updateRow(index, { date: event.target.value })} maxLength={80} placeholder="30 November 2026" className="h-9 rounded-md border border-slate-300 px-2.5 text-sm font-normal text-slate-900 outline-none focus:border-[#174a78]" />
              </label>
              <label className="grid gap-1 text-xs font-medium text-slate-600">Waktu
                <input value={row.time} onChange={(event) => updateRow(index, { time: event.target.value })} placeholder="07:30–08:30" className="h-9 rounded-md border border-slate-300 px-2.5 text-sm font-normal text-slate-900 outline-none focus:border-[#174a78]" />
              </label>
              <div className="hidden md:block" />
              <label className="grid gap-1 text-xs font-medium text-slate-600">Mata pelajaran / kelas
                <textarea value={row.subjects} onChange={(event) => updateRow(index, { subjects: event.target.value })} rows={Math.max(2, row.subjects.split("\n").length)} placeholder={"Bahasa Indonesia\nAkuntansi Keuangan | XI–XII AKL"} className="min-h-20 rounded-md border border-slate-300 px-2.5 py-2 text-sm font-normal text-slate-900 outline-none focus:border-[#174a78]" />
              </label>
              <label className="grid gap-1 text-xs font-medium text-slate-600">Guru pengawas
                <textarea value={row.supervisors} onChange={(event) => updateRow(index, { supervisors: event.target.value })} rows={Math.max(2, row.supervisors.split("\n").length)} placeholder={"1 | Nama guru ruang 1\n2 | Nama guru ruang 2"} className="min-h-20 rounded-md border border-slate-300 px-2.5 py-2 text-sm font-normal text-slate-900 outline-none focus:border-[#174a78]" />
              </label>
              <div className="flex justify-end md:col-span-2">
                <Button type="button" variant="ghost" size="sm" className="text-red-700 hover:text-red-800" onClick={() => setRows((current) => current.filter((_, rowIndex) => rowIndex !== index))} disabled={isSaving}>
                  <Trash2 className="h-4 w-4" /> Hapus sesi ini
                </Button>
              </div>
            </div>
          </details>
        ))}
      </div>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-3">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>Batal</Button>
        <Button type="button" onClick={() => void save()} disabled={isSaving || rows.length === 0}>
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {isSaving ? "Menyimpan…" : "Simpan perubahan"}
        </Button>
      </div>
    </section>
  );
}
