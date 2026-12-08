import { Suspense } from "react";
import { redirect } from "next/navigation";
import { StudentExamList } from "@/components/dashboard/student-exam-list";
import { getCurrentSession } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/lib/db/queries";

export const metadata = {
  title: "Ujian Online",
};

async function StudentExamsContent() {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "STUDENT") redirect("/unauthorized");

  const data = await getStudentDashboardData(user.id);
  return <StudentExamList exams={data.exams} source={data.source} />;
}

export default function StudentExamsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-sm text-slate-500">Memuat daftar ujian...</div>
      }
    >
      <StudentExamsContent />
    </Suspense>
  );
}
