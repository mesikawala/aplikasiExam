import { Suspense } from "react";
import { redirect } from "next/navigation";
import { StudentResults } from "@/components/dashboard/student-results";
import { getCurrentSession } from "@/lib/auth/session";
import { getStudentPublishedResults } from "@/lib/db/exam-results";

export const metadata = { title: "Hasil Ujian" };

interface PageProps { searchParams: Promise<{ page?: string; exam?: string }> }

async function StudentResultsContent({ searchParams }: PageProps) {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "STUDENT") redirect("/unauthorized");
  const params = await searchParams;
  const page = Number(params.page);
  const data = await getStudentPublishedResults(user.id, page, params.exam);
  return <StudentResults data={data} />;
}

export default function StudentExamResultsPage({ searchParams }: PageProps) {
  return <Suspense fallback={<div className="py-10 text-sm text-slate-500">Memuat hasil ujian…</div>}><StudentResultsContent searchParams={searchParams} /></Suspense>;
}
