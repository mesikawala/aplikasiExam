import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ExamEditPage } from "@/components/dashboard/exam-edit-page";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/prisma";

export const metadata = { title: "Edit Ujian Guru" };

async function TeacherEditExamContent({ params }: { params: Promise<{ examinationId: string }> }) {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "TEACHER") redirect("/unauthorized");
  if (!isDatabaseConfigured()) return <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Database belum dikonfigurasi.</p>;
  const { examinationId } = await params;
  return <ExamEditPage examinationId={examinationId} mode="TEACHER" userId={user.id} />;
}

export default function TeacherEditExamPage({ params }: { params: Promise<{ examinationId: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600" role="status">Memuat editor ujian…</div>}>
      <TeacherEditExamContent params={params} />
    </Suspense>
  );
}
