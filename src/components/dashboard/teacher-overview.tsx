"use client";

import { useMemo, useState } from "react";
import { BookOpen, Search, UsersRound } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { ExamRowActions } from "@/components/dashboard/exam-row-actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { DashboardStatItem, TeacherExamSummary } from "@/types/academic";
import type { SessionUser } from "@/types/auth";

interface TeacherOverviewProps {
  user: SessionUser;
  stats: DashboardStatItem[];
  exams: TeacherExamSummary[];
  profile: {
    nuptk: string | null;
    subjectNames: string[];
    homeroomClassNames: string[];
  } | null;
  source: "supabase" | "error";
}

export function TeacherOverview({ user, stats, exams, profile, source }: TeacherOverviewProps) {
  const [query, setQuery] = useState("");
  const filteredExams = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return exams;
    return exams.filter((exam) =>
      [exam.title, exam.subjectName, exam.className].some((value) =>
        value.toLowerCase().includes(search)
      )
    );
  }, [query, exams]);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#174a78]">Dashboard Guru</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
            Halo, {user.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Ringkasan mata pelajaran, kelas wali, dan ujian yang terhubung ke akun Anda.
          </p>
        </div>
        <Badge variant="secondary" className="w-fit">
          {profile?.nuptk ? "NUPTK " + profile.nuptk : "Akun Guru"}
        </Badge>
      </header>

      {source === "error" && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          Data dashboard guru belum dapat dimuat dari database.
        </div>
      )}

      <section aria-label="Ringkasan guru" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => <StatCard key={stat.id} stat={stat} />)}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card className="shadow-none">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#174a78]" />
              <CardTitle className="text-base">Mata Pelajaran Diampu</CardTitle>
            </div>
            <CardDescription>Penugasan yang dicatat admin untuk akun ini.</CardDescription>
          </CardHeader>
          <CardContent>
            {profile?.subjectNames.length ? (
              <ul className="divide-y divide-slate-100">
                {profile.subjectNames.map((subject) => (
                  <li key={subject} className="py-2.5 text-sm text-slate-800">{subject}</li>
                ))}
              </ul>
            ) : (
              <p className="rounded-lg bg-slate-50 px-3 py-3 text-sm text-slate-600">
                Mata pelajaran belum ditetapkan. Hubungi admin sekolah.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <UsersRound className="h-4 w-4 text-[#174a78]" />
              <CardTitle className="text-base">Kelas Wali</CardTitle>
            </div>
            <CardDescription>Kelas yang ditetapkan sebagai wali kelas.</CardDescription>
          </CardHeader>
          <CardContent>
            {profile?.homeroomClassNames.length ? (
              <ul className="divide-y divide-slate-100">
                {profile.homeroomClassNames.map((className) => (
                  <li key={className} className="py-2.5 text-sm text-slate-800">{className}</li>
                ))}
              </ul>
            ) : (
              <p className="rounded-lg bg-slate-50 px-3 py-3 text-sm text-slate-600">
                Belum ditetapkan sebagai wali kelas.
              </p>
            )}
          </CardContent>
        </Card>
      </section>

      <Card className="overflow-hidden shadow-none">
        <CardHeader className="flex flex-col gap-3 border-b border-slate-200 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CardTitle>Ujian Saya</CardTitle>
            <CardDescription className="mt-1">Ujian yang dibuat atau ditugaskan kepada Anda.</CardDescription>
          </div>
          {exams.length > 0 && (
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari ujian, mapel, kelas"
                className="pl-9"
                aria-label="Cari ujian guru"
              />
            </div>
          )}
        </CardHeader>
        {exams.length === 0 ? (
          <CardContent className="flex min-h-44 flex-col items-center justify-center gap-2 px-5 text-center">
            <BookOpen className="h-6 w-6 text-slate-400" />
            <p className="font-medium text-slate-800">Belum ada ujian untuk akun ini</p>
            <p className="max-w-md text-sm text-slate-500">
              Ujian akan muncul setelah dibuat atau ditugaskan kepada Anda.
            </p>
          </CardContent>
        ) : filteredExams.length === 0 ? (
          <CardContent className="py-12 text-center text-sm text-slate-500">
            Tidak ada ujian yang cocok dengan pencarian.
          </CardContent>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ujian</TableHead>
                  <TableHead>Mata Pelajaran</TableHead>
                  <TableHead>Kelas</TableHead>
                  <TableHead>Soal / Durasi</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredExams.map((exam) => (
                  <TableRow key={exam.id}>
                    <TableCell>
                      <p className="font-medium text-slate-900">{exam.title}</p>
                      <p className="mt-1 text-xs text-slate-500">{exam.scheduleLabel}</p>
                    </TableCell>
                    <TableCell>{exam.subjectName}</TableCell>
                    <TableCell>{exam.className}</TableCell>
                    <TableCell className="text-xs text-slate-600">
                      {exam.questionCount} soal · {exam.durationMinutes} menit
                    </TableCell>
                    <TableCell>
                      <Badge variant={exam.status === "PUBLISHED" ? "success" : exam.status === "ARCHIVED" ? "outline" : "muted"}>
                        {exam.status === "PUBLISHED" ? "Terpublikasi" : exam.status === "ARCHIVED" ? "Diarsipkan" : "Draf"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <ExamRowActions
                        examinationId={exam.id}
                        title={exam.title}
                        status={exam.status}
                        endAt={exam.endAt}
                        disabled={source !== "supabase"}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
}
