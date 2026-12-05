import { Suspense } from "react";
import { redirect } from "next/navigation";
import { TeacherOverview } from "@/components/dashboard/teacher-overview";
import { getCurrentSession } from "@/lib/auth/session";

export const metadata = {
  title: "Dashboard Guru",
};

async function TeacherContent() {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "TEACHER") redirect("/unauthorized");

  return <TeacherOverview user={user} />;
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

