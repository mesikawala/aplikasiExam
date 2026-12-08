import { Suspense } from "react";
import { redirect } from "next/navigation";
import { TeacherOverview } from "@/components/dashboard/teacher-overview";
import { getCurrentSession } from "@/lib/auth/session";
import { getTeacherDashboardData } from "@/lib/db/queries";

export const metadata = {
  title: "Dashboard Guru",
};

async function TeacherContent() {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "TEACHER") redirect("/unauthorized");

  const data = await getTeacherDashboardData(user.id);

  return (
    <TeacherOverview
      user={user}
      stats={data.stats}
      exams={data.exams}
      profile={data.profile}
      source={data.source}
    />
  );
}

export default function TeacherDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-sm text-slate-500">
          Memuat Dashboard Guru...
        </div>
      }
    >
      <TeacherContent />
    </Suspense>
  );
}
