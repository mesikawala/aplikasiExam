import { Suspense } from "react";
import { redirect } from "next/navigation";
import { StudentOverview } from "@/components/dashboard/student-overview";
import { getCurrentSession } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/lib/db/queries";

export const metadata = {
  title: "Dashboard Siswa",
};

async function StudentContent() {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "STUDENT") redirect("/unauthorized");

  const data = await getStudentDashboardData(user.id);

  return (
    <StudentOverview
      user={user}
      stats={data.stats}
      exams={data.exams}
      source={data.source}
    />
  );
}

export default function StudentDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-sm text-slate-500">
          Memuat Dashboard Siswa...
        </div>
      }
    >
      <StudentContent />
    </Suspense>
  );
}
