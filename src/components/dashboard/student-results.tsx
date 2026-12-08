"use client";

import { useEffect, useState } from "react";
import { Award, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { StudentResultsPageData } from "@/types/exam-results";

export function StudentResults({ data }: { data: StudentResultsPageData }) {
  const [highlightedResultId, setHighlightedResultId] = useState<string | null>(null);

  useEffect(() => {
    if (!data.highlightExamId || !data.highlightFound) {
      setHighlightedResultId(null);
      return;
    }
    const result = data.items.find((item) => item.examinationId === data.highlightExamId);
    if (!result) return;
    setHighlightedResultId(result.id);
    const frame = window.requestAnimationFrame(() => {
      const visibleRow = Array.from(document.querySelectorAll<HTMLElement>("[data-exam-result]"))
        .find((element) => element.dataset.examResult === result.id && element.getClientRects().length > 0);
      visibleRow?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    const timeout = window.setTimeout(() => setHighlightedResultId(null), 3000);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
    };
  }, [data.highlightExamId, data.highlightFound, data.items]);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl">Hasil Ujian</h1>
        <p className="text-sm text-slate-600">Nilai yang sudah diumumkan guru atau admin.</p>
      </header>

      {data.source === "error" && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Hasil ujian belum dapat dimuat. Coba muat ulang halaman.</div>}
      {data.source === "supabase" && data.highlightExamId && !data.highlightFound && <div role="status" className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">Nilai ujian ini belum diumumkan oleh guru atau admin.</div>}

      <Card className="overflow-hidden shadow-none">
        <CardHeader className="border-b border-slate-200 sm:flex-row sm:items-center sm:justify-between">
          <div><CardTitle>Riwayat nilai</CardTitle><CardDescription className="mt-1">{data.totalCount} hasil diumumkan</CardDescription></div>
          <Badge variant="secondary">{data.totalCount} ujian</Badge>
        </CardHeader>
        {data.items.length === 0 ? (
          <CardContent className="flex min-h-52 flex-col items-center justify-center gap-2 px-5 text-center">
            <Award className="h-6 w-6 text-slate-400" />
            <p className="font-medium text-slate-800">Belum ada nilai diumumkan</p>
            <p className="max-w-sm text-sm text-slate-500">Nilai muncul di halaman ini setelah guru atau admin selesai memeriksa dan mengumumkannya.</p>
            <Link href="/siswa/ujian" className="mt-2 text-sm font-medium text-[#174a78] hover:underline">Kembali ke daftar ujian</Link>
          </CardContent>
        ) : (
          <>
            <div className="divide-y divide-slate-200 md:hidden">
              {data.items.map((item) => <article data-exam-result={item.id} key={item.id} className={`flex items-center justify-between gap-4 p-4 transition-colors duration-300 ${highlightedResultId === item.id ? "bg-amber-50 ring-1 ring-inset ring-amber-200" : ""}`}><div className="min-w-0"><p className="truncate text-sm font-medium text-slate-900">{item.title}</p><p className="mt-1 truncate text-xs text-slate-500">{item.subjectName} · {item.className}</p><p className="mt-1 text-xs text-slate-500">{formatDate(item.submittedAt)}</p></div><ScoreBadge score={item.percentage} passed={item.isPassed} /></article>)}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full table-fixed text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-600"><tr><th className="w-[38%] px-4 py-3 font-medium">Ujian</th><th className="w-[22%] px-4 py-3 font-medium">Mata pelajaran</th><th className="w-[18%] px-4 py-3 font-medium">Dikumpulkan</th><th className="w-[12%] px-4 py-3 font-medium">Nilai</th><th className="w-[10%] px-4 py-3 font-medium">Status</th></tr></thead>
                <tbody className="divide-y divide-slate-200">{data.items.map((item) => <tr data-exam-result={item.id} key={item.id} className={`transition-colors duration-300 ${highlightedResultId === item.id ? "bg-amber-50 ring-1 ring-inset ring-amber-200" : ""}`}><td className="px-4 py-3 font-medium text-slate-900">{item.title}<p className="mt-0.5 text-xs font-normal text-slate-500">{item.className}</p></td><td className="px-4 py-3 text-slate-700">{item.subjectName}</td><td className="px-4 py-3 text-xs text-slate-600">{formatDate(item.submittedAt)}</td><td className="px-4 py-3 font-semibold tabular-nums text-slate-900">{Math.round(item.percentage)} / 100</td><td className="px-4 py-3"><Badge variant={item.isPassed ? "success" : "warning"}>{item.isPassed ? "Tuntas" : "Belum tuntas"}</Badge></td></tr>)}</tbody>
              </table>
            </div>
            {data.pageCount > 1 && <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm"><span className="text-slate-500">Halaman {data.page} dari {data.pageCount}</span><div className="flex gap-2"><Link href={`/siswa/hasil-ujian?page=${data.page - 1}`} aria-disabled={data.page <= 1} tabIndex={data.page <= 1 ? -1 : undefined} className={`inline-flex h-8 items-center gap-1 rounded-md border px-3 text-xs ${data.page <= 1 ? "pointer-events-none opacity-50" : "hover:bg-slate-50"}`}><ArrowLeft className="h-3.5 w-3.5" />Sebelumnya</Link><Link href={`/siswa/hasil-ujian?page=${data.page + 1}`} aria-disabled={data.page >= data.pageCount} tabIndex={data.page >= data.pageCount ? -1 : undefined} className={`inline-flex h-8 items-center rounded-md border px-3 text-xs ${data.page >= data.pageCount ? "pointer-events-none opacity-50" : "hover:bg-slate-50"}`}>Berikutnya</Link></div></div>}
          </>
        )}
      </Card>
    </div>
  );
}

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" }).format(new Date(value));
}

function ScoreBadge({ score, passed }: { score: number; passed: boolean }) {
  return <div className="shrink-0 text-right"><p className="text-sm font-semibold tabular-nums text-slate-900">{Math.round(score)}<span className="font-normal text-slate-500">/100</span></p><Badge className="mt-1" variant={passed ? "success" : "warning"}>{passed ? "Tuntas" : "Belum tuntas"}</Badge></div>;
}
