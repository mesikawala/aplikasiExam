import { ClipboardList } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { UpcomingActionButton } from "@/components/dashboard/upcoming-action-button";
import type { StudentExamScheduleItem } from "@/types/academic";

interface StudentExamListProps {
  exams: StudentExamScheduleItem[];
  source: "supabase" | "demo";
}

export function StudentExamList({ exams, source }: StudentExamListProps) {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl">
          Ujian Online
        </h1>
        <p className="text-sm text-slate-600">
          Pilih ujian yang tersedia untuk melihat tombol mulai.
        </p>
      </header>

      {source === "demo" && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Ini data contoh untuk pratinjau. Ujian belum tersimpan di database.
        </div>
      )}

      <Card className="overflow-hidden border-slate-200 bg-white shadow-none">
        <CardHeader className="flex flex-col gap-2 border-b border-slate-200 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Daftar Ujian</CardTitle>
            <CardDescription className="mt-1">
              Status mengikuti jadwal mulai dan selesai yang ditetapkan sekolah.
            </CardDescription>
          </div>
          <Badge variant="secondary">{exams.length} ujian</Badge>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ujian</TableHead>
                <TableHead>Mata pelajaran</TableHead>
                <TableHead>Jadwal</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {exams.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-44 text-center">
                    <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                      <ClipboardList className="h-6 w-6 text-slate-400" aria-hidden="true" />
                      <p className="font-medium text-slate-800">Belum ada ujian</p>
                      <p className="text-sm text-slate-500">
                        Ujian yang dijadwalkan untuk kelasmu akan muncul di sini.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                exams.map((exam) => (
                  <TableRow key={exam.id}>
                    <TableCell className="min-w-48">
                      <p className="font-medium text-slate-900">{exam.title}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {exam.durationMinutes} menit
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
                              : exam.state === "Terlewat"
                                ? "outline"
                              : "secondary"
                        }
                      >
                        {exam.state}
                      </Badge>
                    </TableCell>
                    <TableCell className="min-w-40 text-right">
                      {exam.state === "Tersedia" ? (
                        source === "supabase" ? (
                          <Link
                            href={`/siswa/ujian/${encodeURIComponent(exam.id)}`}
                            className="inline-flex min-h-9 items-center justify-center rounded-lg bg-[#174a78] px-3 text-xs font-medium text-white hover:bg-[#123d64]"
                          >
                            Mulai ujian
                          </Link>
                        ) : (
                          <Button type="button" variant="outline" size="sm" disabled>
                            Pratinjau saja
                          </Button>
                        )
                      ) : exam.state === "Selesai" ? (
                        source === "supabase" ? (
                          <Link
                            href={`/siswa/hasil-ujian?exam=${encodeURIComponent(exam.id)}`}
                            className="inline-flex min-h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                          >
                            Lihat hasil
                          </Link>
                        ) : (
                          <UpcomingActionButton
                            label="Lihat hasil"
                            featureTitle={`Hasil: ${exam.title}`}
                            phaseLabel="Pratinjau"
                            buttonBadgeLabel="Info"
                            description="Rincian hasil contoh belum terhubung ke database."
                            variant="outline"
                          />
                        )
                      ) : exam.state === "Terlewat" ? (
                        <Button type="button" variant="outline" size="sm" disabled>
                          Waktu terlewat
                        </Button>
                      ) : (
                        <Button type="button" variant="outline" size="sm" disabled>
                          Mulai ujian
                        </Button>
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
