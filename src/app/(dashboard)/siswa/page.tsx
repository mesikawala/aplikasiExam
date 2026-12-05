import { Suspense } from "react";
import { redirect } from "next/navigation";
import { StudentOverview } from "@/components/dashboard/student-overview";
import { getCurrentSession } from "@/lib/auth/session";

export const metadata = {
  title: "Dashboard Siswa",
};

async function StudentContent() {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "STUDENT") redirect("/unauthorized");

  return <StudentOverview user={user} />;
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

