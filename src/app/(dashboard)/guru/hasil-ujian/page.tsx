import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ExamResultsDashboard } from "@/components/dashboard/exam-results-dashboard";
import { getCurrentSession } from "@/lib/auth/session";
import { getExamResultsDashboard } from "@/lib/db/exam-results";

export const metadata = { title: "Hasil Ujian Siswa" };

interface PageProps { searchParams: Promise<{ subject?: string; exam?: string; page?: string; examPage?: string }> }

async function ResultsContent({ searchParams }: PageProps) {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "TEACHER") redirect("/unauthorized");
  const params = await searchParams;
  const page = Number(params.page);
  const examPage = Number(params.examPage);
  const data = await getExamResultsDashboard("TEACHER", user.id, params.subject, params.exam, page, examPage);
  return <ExamResultsDashboard data={data} role="TEACHER" />;
}

export default function TeacherExamResultsPage({ searchParams }: PageProps) {
  return <Suspense fallback={<div className="py-10 text-sm text-slate-500">Memuat hasil ujian…</div>}><ResultsContent searchParams={searchParams} /></Suspense>;
}
