import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminStudentTables } from "@/components/dashboard/admin-student-tables";
import { getCurrentSession } from "@/lib/auth/session";
import { getAdminStudentsByClass } from "@/lib/db/queries";

export const metadata = {
  title: "Tabel Siswa",
};

async function AdminStudentsContent() {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/unauthorized");

  const groups = await getAdminStudentsByClass();

  return <AdminStudentTables groups={groups} />;
}

export default function AdminStudentsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-sm text-slate-500">
          Memuat Tabel Siswa...
        </div>
      }
    >
      <AdminStudentsContent />
    </Suspense>
  );
}

