"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ClipboardList, Pencil, Plus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ExamRowActions } from "@/components/dashboard/exam-row-actions";
import { ExpandableText } from "@/components/dashboard/expandable-text";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AdminExamListData } from "@/types/academic";

interface AdminExamTableProps {
  data: AdminExamListData;
  basePath?: string;
  createLabel?: string;
  description?: string;
  initialSelectMode?: boolean;
}

function getStatusLabel(status: string) {
  if (status === "PUBLISHED") return "Terpublikasi";
  if (status === "ARCHIVED") return "Diarsipkan";
  return "Draf";
}

export function AdminExamTable({
  data,
  basePath = "/admin/ujian",
  createLabel = "Tambah ujian",
  description = "Lihat daftar ujian, mata pelajaran, kelas, dan statusnya.",
  initialSelectMode = false,
}: AdminExamTableProps) {
  const router = useRouter();
  const [isSelectingExamToEdit, setIsSelectingExamToEdit] = useState(initialSelectMode && data.source === "supabase");
  const previousPage = data.page > 1 ? data.page - 1 : null;
  const nextPage = data.page < data.pageCount ? data.page + 1 : null;
  const editableExamIds = new Set(data.editableExams.map((exam) => exam.id));

  function openExamEditor(examinationId: string) {
    if (data.source !== "supabase" || !editableExamIds.has(examinationId)) return;
    router.push(`${basePath}/${encodeURIComponent(examinationId)}/edit`);
  }

  function getUnavailableReason(exam: AdminExamListData["items"][number]) {
    if (basePath === "/guru/ujian" && exam.status === "PUBLISHED") return "Khusus admin";
    if (exam.attemptCount > 0) return "Ada riwayat siswa";
    return "Tidak tersedia";
  }

  function pageHref(page: number) {
    const params = new URLSearchParams({ page: String(page) });
    if (isSelectingExamToEdit) params.set("edit", "1");
    return `${basePath}?${params.toString()}`;
  }

  function toggleEditSelection() {
    const nextValue = !isSelectingExamToEdit;
    setIsSelectingExamToEdit(nextValue);
    const params = new URLSearchParams(window.location.search);
    if (nextValue) params.set("edit", "1");
    else params.delete("edit");
    const query = params.toString();
    router.replace(`${basePath}${query ? `?${query}` : ""}`, { scroll: false });
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <h1 className="text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl">
              Kelola Ujian
            </h1>
            <p className="text-sm text-slate-600">
              {description}
            </p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <Button
              type="button"
              variant="outline"
              onClick={toggleEditSelection}
              aria-pressed={isSelectingExamToEdit}
              disabled={!isSelectingExamToEdit && (data.source !== "supabase" || data.editableExams.length === 0)}
              title={!data.editableExams.length ? "Belum ada ujian yang bisa diedit" : undefined}
            >
              {isSelectingExamToEdit ? <X aria-hidden="true" /> : <Pencil aria-hidden="true" />}
              {isSelectingExamToEdit ? "Batal" : "Edit Ujian"}
            </Button>
            <Link
              href={`${basePath}/tambah`}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#174a78] px-4 text-sm font-medium text-white hover:bg-[#123d64]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {createLabel}
            </Link>
          </div>
        </div>
      </div>

      {data.source === "demo" && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Data contoh untuk pratinjau tampilan. Daftar ini belum tersimpan di database.
        </div>
      )}
      {data.source === "error" && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          Daftar ujian belum bisa dimuat dari database. Coba muat ulang halaman.
        </div>
      )}

      <Card className="overflow-hidden border-slate-200 bg-white shadow-none">
        <CardHeader className="flex flex-col gap-2 border-b border-slate-200 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Daftar Ujian</CardTitle>
            <CardDescription className="mt-1">
              Ujian yang tercatat untuk tahun ajaran aktif.
            </CardDescription>
          </div>
          <Badge variant="secondary">{data.totalCount} ujian</Badge>
        </CardHeader>

        {isSelectingExamToEdit && (
          <div role="status" className="border-b border-slate-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
            Pilih ujian yang ingin diedit dari daftar. {basePath === "/guru/ujian" ? "Guru hanya dapat memilih draf miliknya." : "Ujian terpublikasi bisa dipilih admin; ujian dengan riwayat siswa dikunci agar jawaban sebelumnya tetap aman."}
          </div>
        )}

        <CardContent className="p-0">
          {data.items.length === 0 ? (
            <div className="flex h-44 flex-col items-center justify-center gap-2 px-4 text-center">
              <ClipboardList className="h-6 w-6 text-slate-400" aria-hidden="true" />
              <p className="font-medium text-slate-800">Belum ada ujian</p>
              <p className="text-sm text-slate-500">
                Daftar ujian akan muncul di sini setelah tersedia.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3 p-3 md:hidden">
                {data.items.map((exam) => (
                  <article key={exam.id} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <ExpandableText text={exam.title} className="text-sm font-medium text-slate-900" />
                        <div className="mt-1 space-y-0.5 text-xs text-slate-500">
                          <ExpandableText text={exam.subjectName} />
                          <ExpandableText text={exam.className} />
                        </div>
                      </div>
                      <Badge
                        className="shrink-0"
                        variant={exam.status === "PUBLISHED" ? "success" : exam.status === "ARCHIVED" ? "outline" : "muted"}
                      >
                        {getStatusLabel(exam.status)}
                      </Badge>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-slate-600">
                      <ExpandableText text={exam.scheduleLabel} className="min-w-0 flex-1" />
                      <span>{exam.questionCount} soal · {exam.durationMinutes} menit</span>
                    </div>
                    <div className="mt-3 flex justify-end">
                      {isSelectingExamToEdit ? (
                        editableExamIds.has(exam.id) ? (
                          <Button type="button" size="sm" onClick={() => openExamEditor(exam.id)}>
                            <Pencil aria-hidden="true" /> Pilih untuk edit
                          </Button>
                        ) : <span className="self-center text-xs text-slate-500">{getUnavailableReason(exam)}</span>
                      ) : (
                        <ExamRowActions
                          examinationId={exam.id}
                          title={exam.title}
                          status={exam.status}
                          endAt={exam.endAt}
                          disabled={data.source !== "supabase"}
                        />
                      )}
                    </div>
                  </article>
                ))}
              </div>

              <div className="hidden md:block">
                <Table className="table-fixed">
                  <colgroup>
                    <col className="w-[35%] xl:w-[15%]" />
                    <col className="hidden xl:table-column xl:w-[17%]" />
                    <col className="hidden xl:table-column xl:w-[9%]" />
                    <col className="w-[30%] xl:w-[18%]" />
                    <col className="hidden xl:table-column xl:w-[15%]" />
                    <col className="w-[16%] xl:w-[13%]" />
                    <col className="w-[19%] xl:w-[12%]" />
                  </colgroup>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="px-2 xl:px-4">Ujian</TableHead>
                      <TableHead className="hidden px-2 xl:table-cell xl:px-4">Mata pelajaran</TableHead>
                      <TableHead className="hidden px-2 xl:table-cell xl:px-4">Kelas</TableHead>
                      <TableHead className="px-2 xl:px-4">Jadwal</TableHead>
                      <TableHead className="hidden px-2 xl:table-cell xl:px-4">Soal / Durasi</TableHead>
                      <TableHead className="px-2 xl:px-4">Status</TableHead>
                      <TableHead className="px-2 xl:px-4">{isSelectingExamToEdit ? "Pilih ujian" : "Aksi"}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.items.map((exam) => (
                      <TableRow key={exam.id}>
                        <TableCell className="break-words px-2 py-3 text-xs font-medium text-slate-900 xl:px-4 xl:text-sm">
                          <ExpandableText text={exam.title} />
                          <div className="mt-1 space-y-0.5 text-[11px] font-normal text-slate-500 xl:hidden">
                            <ExpandableText text={exam.subjectName} />
                            <ExpandableText text={exam.className} />
                            <span className="block">{exam.questionCount} soal · {exam.durationMinutes} menit</span>
                          </div>
                        </TableCell>
                        <TableCell className="hidden break-words px-2 py-3 text-xs xl:table-cell xl:px-4 xl:text-sm">
                          <ExpandableText text={exam.subjectName} />
                        </TableCell>
                        <TableCell className="hidden break-words px-2 py-3 text-xs xl:table-cell xl:px-4 xl:text-sm">
                          <ExpandableText text={exam.className} />
                        </TableCell>
                        <TableCell className="break-words px-2 py-3 text-xs text-slate-600 xl:px-4 xl:text-sm">
                          <ExpandableText text={exam.scheduleLabel} />
                        </TableCell>
                        <TableCell className="hidden break-words px-2 py-3 text-xs text-slate-600 xl:table-cell xl:px-4 xl:text-sm">
                          {exam.questionCount} soal · {exam.durationMinutes} menit
                        </TableCell>
                        <TableCell className="px-2 py-3 xl:px-4">
                          <Badge
                            className="whitespace-normal text-center text-[10px] xl:text-xs"
                            variant={exam.status === "PUBLISHED" ? "success" : exam.status === "ARCHIVED" ? "outline" : "muted"}
                          >
                            {getStatusLabel(exam.status)}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-1 py-3 xl:px-4">
                          <div className="flex justify-end">
                            {isSelectingExamToEdit ? (
                              editableExamIds.has(exam.id) ? (
                                <Button type="button" size="sm" onClick={() => openExamEditor(exam.id)} className="whitespace-nowrap">
                                  <Pencil aria-hidden="true" /> Pilih
                                </Button>
                              ) : <span className="text-xs text-slate-500">{getUnavailableReason(exam)}</span>
                            ) : (
                              <ExamRowActions
                                examinationId={exam.id}
                                title={exam.title}
                                status={exam.status}
                                endAt={exam.endAt}
                                disabled={data.source !== "supabase"}
                                compact
                              />
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>

        {data.pageCount > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3">
            <span className="text-xs text-slate-500">
              Halaman {data.page} dari {data.pageCount}
            </span>
            <div className="flex gap-2">
              {previousPage ? (
                <Link
                  href={pageHref(previousPage)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-slate-200 px-3 text-sm text-slate-700 hover:bg-slate-50"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Sebelumnya
                </Link>
              ) : (
                <span className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-slate-200 px-3 text-sm text-slate-400">
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Sebelumnya
                </span>
              )}
              {nextPage ? (
                <Link
                  href={pageHref(nextPage)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-slate-200 px-3 text-sm text-slate-700 hover:bg-slate-50"
                >
                  Berikutnya
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <span className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-slate-200 px-3 text-sm text-slate-400">
                  Berikutnya
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              )}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
