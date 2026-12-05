"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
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
import { STUDENT_EXAMS, STUDENT_STATS } from "@/data/mock-data";
import type { SessionUser } from "@/types/auth";

interface StudentOverviewProps {
  user: SessionUser;
}

export function StudentOverview({ user }: StudentOverviewProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "Semua" | "Tersedia" | "Terjadwal" | "Selesai"
  >("Semua");

  const filteredExams = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STUDENT_EXAMS.filter((exam) => {
      const matchesStatus =
        statusFilter === "Semua" || exam.state === statusFilter;
      const matchesQuery =
        !q ||
        exam.title.toLowerCase().includes(q) ||
        exam.subjectName.toLowerCase().includes(q) ||
        exam.teacherName.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [query, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Dashboard Siswa
            </h1>
            {user.classLabel && (
              <Badge variant="secondary">Kelas {user.classLabel}</Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Selamat datang, {user.fullName}. Pantau jadwal ujian online dan hasil belajar Anda.
          </p>
        </div>

        <UpcomingActionButton
          label="Lihat Semua Mapel & Guru"
          featureTitle="Daftar Mata Pelajaran & Guru Pengampu"
          phaseLabel="Tahap 2"
          description="Halaman khusus daftar mata pelajaran kelas beserta profil guru pengampu akan tersedia pada Tahap 2."
        />
      </div>

      <PhaseNoticeBanner
        title="Fondasi Dashboard Siswa Aktif"
        description="Jadwal ujian dan nilai di bawah ini menggunakan data contoh Tahap 1. Ruang ujian CBT dengan timer, penyimpanan jawaban otomatis, dan hasil penilaian penuh akan hadir di Tahap 3."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STUDENT_STATS.map((stat) => (
          <StatCard key={stat.id} stat={stat} />
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle>Jadwal Ujian & Hasil Terpublikasi</CardTitle>
            <CardDescription className="mt-1">
              Daftar ujian harian dan semester untuk kelas Anda.
            </CardDescription>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
              {(["Semua", "Tersedia", "Terjadwal", "Selesai"] as const).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      statusFilter === tab
                        ? "bg-blue-700 text-white"
                        : "text-slate-600 hover:text-blue-700"
                    }`}
                  >
                    {tab}
                  </button>
                )
              )}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari ujian atau mapel..."
                className="pl-9"
                aria-label="Cari jadwal ujian siswa"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ujian</TableHead>
                <TableHead>Mata Pelajaran</TableHead>
                <TableHead>Guru Pengampu</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Nilai</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredExams.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-slate-500">
                    Tidak ada jadwal ujian yang sesuai dengan filter pencarian.
                  </TableCell>
                </TableRow>
              ) : (
                filteredExams.map((exam) => (
                  <TableRow key={exam.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-slate-900">{exam.title}</p>
                        <p className="text-xs text-slate-500">
                          {exam.scheduleLabel} · {exam.durationMinutes} menit
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>{exam.subjectName}</TableCell>
                    <TableCell className="text-slate-600">{exam.teacherName}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          exam.state === "Tersedia"
                            ? "default"
                            : exam.state === "Selesai"
                              ? "success"
                              : "secondary"
                        }
                      >
                        {exam.state}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-semibold text-slate-900">
                      {exam.publishedScore !== null ? exam.publishedScore : "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      {exam.state === "Selesai" ? (
                        <UpcomingActionButton
                          label="Detail Hasil"
                          featureTitle={`Hasil Ujian: ${exam.title}`}
                          phaseLabel="Tahap 3"
                          description="Rincian jawaban pilihan ganda, komentar koreksi essay, dan pembahasan soal akan ditampilkan pada Tahap 3."
                        />
                      ) : (
                        <UpcomingActionButton
                          label={exam.state === "Tersedia" ? "Kerjakan" : "Info Jadwal"}
                          featureTitle={`Ujian Online (CBT): ${exam.title}`}
                          phaseLabel="Tahap 3"
                          description="Ruang pengerjaan ujian CBT dengan penghitung waktu mundur, navigasi nomor soal, dan penyimpanan jawaban otomatis dijadwalkan pada Tahap 3."
                          variant={exam.state === "Tersedia" ? "default" : "outline"}
                        />
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

