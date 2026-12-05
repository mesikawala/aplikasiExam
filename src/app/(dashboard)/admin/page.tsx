import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminOverview } from "@/components/dashboard/admin-overview";
import { getCurrentSession } from "@/lib/auth/session";
import { getAdminDashboardData } from "@/lib/db/queries";

export const metadata = {
  title: "Dashboard Admin",
};

async function AdminContent() {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/unauthorized");

  const data = await getAdminDashboardData();

  return (
    <AdminOverview
      stats={data.stats}
      records={data.records}
    />
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-sm text-slate-500">
          Memuat Dashboard Administrator...
        </div>
      }
    >
      <AdminContent />
    </Suspense>
  );
}
