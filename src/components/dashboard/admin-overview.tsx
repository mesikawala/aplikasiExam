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
import { ADMIN_ACADEMIC_RECORDS, ADMIN_STATS } from "@/data/mock-data";
import type { SessionUser } from "@/types/auth";

interface AdminOverviewProps {
  user: SessionUser;
}

export function AdminOverview({ user }: AdminOverviewProps) {
  const [query, setQuery] = useState("");

  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ADMIN_ACADEMIC_RECORDS;
    return ADMIN_ACADEMIC_RECORDS.filter(
      (record) =>
        record.className.toLowerCase().includes(q) ||
        record.major.toLowerCase().includes(q) ||
        record.homeroomTeacher.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard Administrator
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Selamat datang, {user.fullName}. Pantau ringkasan data akademik sekolah di sini.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <UpcomingActionButton
            label="Tambah Siswa"
            featureTitle="Manajemen Data Siswa"
            phaseLabel="Tahap 2"
            description="Formulir penambahan, penyuntingan, dan impor data siswa ke PostgreSQL akan tersedia pada Tahap 2 (Manajemen Akademik)."
            variant="default"
          />
          <UpcomingActionButton
            label="Kelola Tahun Ajaran"
            featureTitle="Pengaturan Tahun Ajaran & Semester"
            phaseLabel="Tahap 2"
            description="Pengaturan periode tahun ajaran aktif dan semester ganjil/genap akan diimplementasikan pada Tahap 2."
          />
        </div>
      </div>

      <PhaseNoticeBanner
        title="Fondasi Dashboard Admin Aktif"
        description="Statistik dan tabel kelas menggunakan data contoh Tahap 1. Fitur CRUD Siswa, Guru, Kelas, Jurusan, Mata Pelajaran, dan Pengawasan Ujian disiapkan di menu samping dengan status Segera."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {ADMIN_STATS.map((stat) => (
          <StatCard key={stat.id} stat={stat} />
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Ringkasan Kelas & Jurusan</CardTitle>
            <CardDescription className="mt-1">
              Daftar rombongan belajar aktif beserta wali kelas dan jumlah ujian terjadwal.
            </CardDescription>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari kelas, jurusan, atau wali..."
              className="pl-9"
              aria-label="Cari kelas dan jurusan"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kelas</TableHead>
                <TableHead>Jurusan</TableHead>
                <TableHead>Wali Kelas</TableHead>
                <TableHead>Jumlah Siswa</TableHead>
                <TableHead>Ujian Aktif</TableHead>
                <TableHead>Tahun Ajaran</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRecords.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-slate-500">
                    Tidak ada data kelas yang sesuai dengan pencarian &quot;{query}&quot;.
                  </TableCell>
                </TableRow>
              ) : (
                filteredRecords.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-semibold text-slate-900">
                      {item.className}
                    </TableCell>
                    <TableCell>{item.major}</TableCell>
                    <TableCell>{item.homeroomTeacher}</TableCell>
                    <TableCell>{item.studentCount} siswa</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{item.activeExams} Ujian</Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-500">
                      {item.academicYear}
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

