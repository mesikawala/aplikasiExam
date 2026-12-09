import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminViolationsDashboard } from "@/components/dashboard/admin-violations-dashboard";
import { getCurrentSession } from "@/lib/auth/session";

export const metadata = { title: "Pelanggaran Ujian" };

async function AdminViolationsContent() {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/unauthorized");
  return <AdminViolationsDashboard />;
}

function AdminViolationsFallback() {
  return (
    <div className="space-y-6" aria-label="Memuat halaman pelanggaran">
      <header className="space-y-2">
        <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
        <div className="h-8 w-48 animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-slate-200" />
      </header>
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <div className="h-5 w-44 animate-pulse rounded bg-slate-200" />
          <div className="mt-2 h-4 w-72 max-w-full animate-pulse rounded bg-slate-100" />
        </div>
        <div className="space-y-4 p-5">
          {[0, 1, 2].map((row) => (
            <div key={row} className="h-16 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      </section>
    </div>
  );
}

export default function AdminViolationsPage() {
  return (
    <Suspense fallback={<AdminViolationsFallback />}>
      <AdminViolationsContent />
    </Suspense>
  );
}
