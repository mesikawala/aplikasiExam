import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ExamEditPage } from "@/components/dashboard/exam-edit-page";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/prisma";

export const metadata = { title: "Edit Ujian" };

async function AdminEditExamContent({ params }: { params: Promise<{ examinationId: string }> }) {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/unauthorized");
  if (!isDatabaseConfigured()) return <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Database belum dikonfigurasi.</p>;
  const { examinationId } = await params;
  return <ExamEditPage examinationId={examinationId} mode="ADMIN" userId={user.id} />;
}

export default function AdminEditExamPage({ params }: { params: Promise<{ examinationId: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600" role="status">Memuat editor ujian…</div>}>
      <AdminEditExamContent params={params} />
    </Suspense>
  );
}
