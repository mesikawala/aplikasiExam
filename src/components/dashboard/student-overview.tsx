"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Search,
} from "lucide-react";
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
import type {
  DashboardStatItem,
  StudentExamScheduleItem,
} from "@/types/academic";
import type { SessionUser } from "@/types/auth";

interface StudentOverviewProps {
  user: SessionUser;
  stats: DashboardStatItem[];
  exams: StudentExamScheduleItem[];
  source: "supabase" | "demo";
}

export function StudentOverview({ user, stats, exams, source }: StudentOverviewProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "Semua" | "Tersedia" | "Terjadwal" | "Selesai"
  >("Semua");

  const filteredExams = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exams.filter((exam) => {
      const matchesStatus =
        statusFilter === "Semua" || exam.state === statusFilter;
      const matchesQuery =
        !q ||
        exam.title.toLowerCase().includes(q) ||
        exam.subjectName.toLowerCase().includes(q) ||
        exam.teacherName.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [query, statusFilter, exams]);

  const nextExam = exams.find((exam) => exam.state === "Tersedia") ??
    exams.find((exam) => exam.state === "Terjadwal");
  const completedExams = exams.filter((exam) => exam.state === "Selesai");
  const averageScore = stats.find((stat) => stat.id === "student-average")?.value ?? "-";

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#174a78]">Portal ujian siswa</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
            Halo, {user.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Lihat jadwal, ujian yang tersedia, dan hasil yang sudah dibagikan.
          </p>
        </div>
        <div className="flex w-fit items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
          <BookOpen className="h-4 w-4 text-[#174a78]" />
          <span>{user.classLabel ? `Kelas ${user.classLabel}` : "Siswa"}</span>
        </div>
      </header>

      <section className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <Card className="overflow-hidden border-[#174a78] bg-[#174a78] text-white shadow-none">
          <div className="flex h-full flex-col justify-between gap-7 p-5 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-blue-100">Ujian berikutnya</p>
                <h2 className="mt-2 max-w-xl text-xl font-semibold leading-snug sm:text-2xl">
                  {nextExam?.title ?? "Belum ada ujian terjadwal"}
                </h2>
                {nextExam && (
                  <p className="mt-2 text-sm text-blue-100">
                    {nextExam.subjectName} <span aria-hidden="true">·</span> {nextExam.scheduleLabel}
                  </p>
                )}
              </div>
              <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 sm:flex">
                <CalendarDays className="h-5 w-5" />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/20 pt-4">
              <p className="text-sm text-blue-100">
                {nextExam
                  ? `${nextExam.durationMinutes} menit · ${nextExam.teacherName}`
                  : "Jadwal ujian dari sekolah akan tampil di sini."}
              </p>
              {nextExam?.state === "Tersedia" ? (
                source === "supabase" ? (
                  <Link
                    href={`/siswa/ujian/${encodeURIComponent(nextExam.id)}`}
                    className="inline-flex min-h-9 items-center justify-center rounded-lg border border-white bg-white px-3 text-sm font-medium text-[#174a78] hover:bg-blue-50"
                  >
                    Mulai ujian
                  </Link>
                ) : (
                  <UpcomingActionButton
                    label="Pratinjau saja"
                    featureTitle="Ujian belum terhubung ke database"
                    phaseLabel="Pratinjau"
                    description="Ujian contoh tidak dapat dimulai. Gunakan ujian yang tersimpan di database sekolah."
                    variant="secondary"
                    className="border-white bg-white text-[#174a78] hover:bg-blue-50"
                  />
                )
              ) : (
                <span className="inline-flex items-center gap-2 rounded-full border border-white/25 px-3 py-1.5 text-xs text-white">
                  <Clock3 className="h-3.5 w-3.5" />
                  {nextExam?.state ?? "Menunggu jadwal"}
                </span>
              )}
            </div>
          </div>
        </Card>

        <Card className="shadow-none">
          <CardHeader className="pb-3">
            <CardTitle>Ringkasan belajar</CardTitle>
            <CardDescription>Catatan dari ujian yang tercatat.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-slate-50 p-3.5">
              <div className="flex items-center gap-2 text-slate-500">
                <CheckCircle2 className="h-4 w-4" />
                <span className="text-xs">Ujian selesai</span>
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-950">
                {completedExams.length}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3.5">
              <div className="flex items-center gap-2 text-slate-500">
                <Award className="h-4 w-4" />
                <span className="text-xs">Rata-rata nilai</span>
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-950">
                {averageScore}{averageScore !== "-" ? <span className="text-sm font-medium text-slate-500"> / 100</span> : null}
              </p>
            </div>
            <p className="col-span-2 border-t border-slate-100 pt-3 text-xs leading-5 text-slate-500">
              Nilai hanya ditampilkan setelah guru memublikasikan hasil ujian.
            </p>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {stats
          .filter((stat) => stat.id !== "student-average" && stat.id !== "student-completed")
          .map((stat) => (
            <Card key={stat.id} className="shadow-none">
              <div className="flex items-center justify-between gap-3 p-4 sm:p-5">
                <div>
                  <p className="text-xs text-slate-500">{stat.label}</p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-950">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{stat.helper}</p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-[#174a78]">
                  {stat.id === "student-upcoming" ? (
                    <Clock3 className="h-4 w-4" />
                  ) : (
                    <BookOpen className="h-4 w-4" />
                  )}
                </div>
              </div>
            </Card>
          ))}
        <Card className="shadow-none">
          <div className="flex items-center justify-between gap-3 p-4 sm:p-5">
            <div>
              <p className="text-xs text-slate-500">Ujian selesai</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-950">
                {completedExams.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">Riwayat yang tercatat</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
        </Card>
      </section>

      <Card className="shadow-none">
        <CardHeader className="gap-4 border-b border-slate-100 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CardTitle>Daftar ujian</CardTitle>
            <CardDescription className="mt-1">
              Jadwal, mata pelajaran, dan hasil ujianmu.
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:items-end">
            <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
              {(["Semua", "Tersedia", "Terjadwal", "Selesai"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  aria-pressed={statusFilter === tab}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    statusFilter === tab
                      ? "bg-white text-[#174a78] shadow-sm"
                      : "text-slate-600 hover:text-slate-950"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari ujian atau mapel"
                className="pl-9"
                aria-label="Cari ujian atau mata pelajaran"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ujian</TableHead>
                  <TableHead>Mata pelajaran</TableHead>
                  <TableHead>Jadwal</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Nilai</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredExams.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-slate-500">
                      Tidak ada ujian yang cocok dengan pencarian ini.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredExams.map((exam) => (
                    <TableRow key={exam.id}>
                      <TableCell className="min-w-52">
                        <p className="font-medium text-slate-900">{exam.title}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {exam.durationMinutes} menit <span aria-hidden="true">·</span> {exam.teacherName}
                        </p>
                      </TableCell>
                      <TableCell className="min-w-36">{exam.subjectName}</TableCell>
                      <TableCell className="min-w-44 text-sm text-slate-600">
                        {exam.scheduleLabel}
                      </TableCell>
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
                      <TableCell className="font-medium tabular-nums text-slate-800">
                        {exam.publishedScore !== null
                          ? `${Math.round(exam.publishedScore)} / 100`
                          : "—"}
                      </TableCell>
                      <TableCell className="min-w-36 text-right">
                        {exam.state === "Tersedia" && source === "supabase" ? (
                          <Link
                            href={`/siswa/ujian/${encodeURIComponent(exam.id)}`}
                            className="inline-flex min-h-9 items-center justify-center rounded-lg bg-[#174a78] px-3 text-xs font-medium text-white hover:bg-[#123d64]"
                          >
                            Mulai ujian
                          </Link>
                        ) : exam.state === "Selesai" && source === "supabase" ? (
                          <Link
                            href={`/siswa/hasil-ujian?exam=${encodeURIComponent(exam.id)}`}
                            className="inline-flex min-h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                          >
                            Lihat hasil
                          </Link>
                        ) : (
                          <UpcomingActionButton
                            label={exam.state === "Tersedia" ? "Pratinjau saja" : exam.state === "Selesai" ? "Lihat hasil" : "Info jadwal"}
                            featureTitle={exam.state === "Selesai" ? `Hasil: ${exam.title}` : `Ujian: ${exam.title}`}
                            phaseLabel={source === "demo" ? "Pratinjau" : "Jadwal"}
                            buttonBadgeLabel="Info"
                            description={source === "demo" ? "Data contoh tidak dapat dipakai untuk memulai ujian." : "Ujian ini belum masuk waktu mulai. Tombol mulai akan aktif sesuai jadwal sekolah."}
                            variant={exam.state === "Tersedia" ? "default" : "outline"}
                          />
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500 sm:px-6">
          <span>{filteredExams.length} ujian ditampilkan</span>
          <span>Data contoh untuk rancangan awal</span>
        </div>
      </Card>
    </div>
  );
}
