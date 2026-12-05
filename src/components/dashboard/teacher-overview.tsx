"use client";

import { useMemo, useState } from "react";
import { FileCheck2, FileUp, Search, Sparkles, UploadCloud } from "lucide-react";
import { PhaseNoticeBanner } from "@/components/dashboard/phase-notice-banner";
import { StatCard } from "@/components/dashboard/stat-card";
import { UpcomingActionButton } from "@/components/dashboard/upcoming-action-button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TEACHER_EXAMS, TEACHER_STATS } from "@/data/mock-data";
import type { SessionUser } from "@/types/auth";

interface TeacherOverviewProps {
  user: SessionUser;
}

const IMPORT_PIPELINE_STEPS = [
  {
    step: "1. Unggah Dokumen",
    detail: "Pilih berkas soal berformat .DOCX atau .PDF",
    icon: UploadCloud,
  },
  {
    step: "2. Parser & AI",
    detail: "Ekstraksi teks soal, opsi jawaban, dan kunci otomatis",
    icon: Sparkles,
  },
  {
    step: "3. Preview & Edit",
    detail: "Guru memeriksa dan menyunting hasil sebelum disimpan",
    icon: FileCheck2,
  },
];

export function TeacherOverview({ user }: TeacherOverviewProps) {
  const [query, setQuery] = useState("");
  const [examFilter, setExamFilter] = useState<"ALL" | "DAILY" | "SEMESTER">("ALL");

  const filteredExams = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TEACHER_EXAMS.filter((exam) => {
      const matchesType = examFilter === "ALL" || exam.type === examFilter;
      const matchesQuery =
        !q ||
        exam.title.toLowerCase().includes(q) ||
        exam.subjectName.toLowerCase().includes(q) ||
        exam.className.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [query, examFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard Guru
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Selamat datang, {user.fullName}. Kelola mata pelajaran, soal, dan jadwal ujian Anda.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <UpcomingActionButton
            label="Buat Ujian Baru"
            featureTitle="Pembuatan Ujian Harian & Semester"
            phaseLabel="Tahap 3"
            description="Wizard pembuatan ujian (pengaturan durasi, jadwal, acak soal, dan target kelas) dijadwalkan pada Tahap 3."
            variant="default"
          />
          <UpcomingActionButton
            label="Import Soal DOCX/PDF"
            featureTitle="Import Soal Otomatis dari Dokumen"
            phaseLabel="Tahap 4"
            description="Fitur unggah DOCX/PDF dengan parser AI dan halaman preview edit soal dijadwalkan pada Tahap 4. Struktur arsitektur awal tersedia di kartu di bawah."
          />
        </div>
      </div>

      <PhaseNoticeBanner
        title="Fondasi Dashboard Guru Aktif"
        description="Data mata pelajaran dan ujian berikut merupakan data contoh Tahap 1. Pembuatan soal, ujian online, dan AI import soal DOCX/PDF akan dikerjakan pada tahap berikutnya."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {TEACHER_STATS.map((stat) => (
          <StatCard key={stat.id} stat={stat} />
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle>Daftar Ujian & Mata Pelajaran Diampu</CardTitle>
            <CardDescription className="mt-1">
              Pantau ujian harian dan ujian semester untuk kelas yang Anda ajar.
            </CardDescription>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
              {(
                [
                  { key: "ALL", label: "Semua" },
                  { key: "DAILY", label: "Harian" },
                  { key: "SEMESTER", label: "Semester" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setExamFilter(tab.key)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    examFilter === tab.key
                      ? "bg-blue-700 text-white"
                      : "text-slate-600 hover:text-blue-700"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari ujian, mapel, kelas..."
                className="pl-9"
                aria-label="Cari ujian guru"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Judul Ujian</TableHead>
                <TableHead>Mata Pelajaran</TableHead>
                <TableHead>Kelas</TableHead>
                <TableHead>Jenis</TableHead>
                <TableHead>Soal / Durasi</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredExams.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-slate-500">
                    Tidak ada ujian yang cocok dengan filter pencarian.
                  </TableCell>
                </TableRow>
              ) : (
                filteredExams.map((exam) => (
                  <TableRow key={exam.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-slate-900">{exam.title}</p>
                        <p className="text-xs text-slate-500">{exam.scheduleLabel}</p>
                      </div>
                    </TableCell>
                    <TableCell>{exam.subjectName}</TableCell>
                    <TableCell className="font-medium">{exam.className}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {exam.type === "DAILY" ? "Ujian Harian" : "Ujian Semester"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">
                      {exam.questionCount} soal · {exam.durationMinutes} menit
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={exam.status === "PUBLISHED" ? "success" : "muted"}
                      >
                        {exam.status === "PUBLISHED" ? "Terpublikasi" : "Draf"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Struktur UI Awal Fitur Import Soal DOCX / PDF */}
      <Card className="border-blue-200 bg-white">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <FileUp className="h-4 w-4 text-blue-700" />
              <CardTitle>Arsitektur Import Soal (DOCX / PDF)</CardTitle>
              <Badge variant="secondary">Struktur UI Awal</Badge>
            </div>
            <CardDescription>
              Alur terencana untuk mengonversi dokumen soal menjadi bank soal digital dengan halaman preview sebelum disimpan.
            </CardDescription>
          </div>
          <UpcomingActionButton
            label="Pratinjau Alur Import"
            featureTitle="Arsitektur Import Soal DOCX / PDF"
            phaseLabel="Tahap 4"
            description="Pada Tahap 4, guru akan mengunggah file DOCX/PDF, sistem mengekstrak butir soal pilihan ganda & essay menggunakan parser + AI, lalu menampilkan halaman preview interaktif agar guru dapat memverifikasi dan mengedit setiap soal sebelum disimpan ke PostgreSQL."
          />
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-3">
            {IMPORT_PIPELINE_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700 border border-blue-100">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {item.step}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                      {item.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

