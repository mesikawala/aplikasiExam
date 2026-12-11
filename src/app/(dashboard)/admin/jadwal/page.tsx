import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminScheduleUpload } from "@/components/dashboard/admin-schedule-upload";
import { SchoolScheduleTable } from "@/components/dashboard/school-schedule-table";
import { getCurrentSession } from "@/lib/auth/session";
import { getActiveSchoolSchedule } from "@/lib/schedule/active-schedule";

export const metadata = {
  title: "Jadwal Ujian",
};

async function AdminScheduleContent() {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/unauthorized");

  const schedule = await getActiveSchoolSchedule();
  return (
    <div className="space-y-6">
      <AdminScheduleUpload hasCurrentSchedule={Boolean(schedule)} />
      <SchoolScheduleTable schedule={schedule} canEdit />
    </div>
  );
}

export default function AdminSchedulePage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-sm text-slate-500">
          Memuat Jadwal Pelajaran...
        </div>
      }
    >
      <AdminScheduleContent />
    </Suspense>
  );
}
