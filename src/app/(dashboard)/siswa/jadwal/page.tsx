import { Suspense } from "react";
import { redirect } from "next/navigation";
import { SchoolScheduleTable } from "@/components/dashboard/school-schedule-table";
import { getCurrentSession } from "@/lib/auth/session";

export const metadata = {
  title: "Jadwal Ujian Siswa",
};

async function StudentScheduleContent() {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "STUDENT") redirect("/unauthorized");

  return <SchoolScheduleTable classLabel={user.classLabel ?? undefined} />;
}

export default function StudentSchedulePage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-sm text-slate-500">Memuat jadwal ujian...</div>
      }
    >
      <StudentScheduleContent />
    </Suspense>
  );
}
