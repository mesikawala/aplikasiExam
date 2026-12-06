import { Suspense } from "react";
import { redirect } from "next/navigation";
import { SchoolScheduleTable } from "@/components/dashboard/school-schedule-table";
import { getCurrentSession } from "@/lib/auth/session";

export const metadata = {
  title: "Jadwal Pelajaran",
};

async function AdminScheduleContent() {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/unauthorized");

  return <SchoolScheduleTable />;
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