import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminExamTable } from "@/components/dashboard/admin-exam-table";
import { getCurrentSession } from "@/lib/auth/session";
import { getAdminExamList } from "@/lib/db/queries";

export const metadata = {
  title: "Kelola Ujian",
};

interface AdminExamsPageProps {
  searchParams: Promise<{ page?: string; edit?: string }>;
}

async function AdminExamsContent({ searchParams }: AdminExamsPageProps) {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/unauthorized");

  const { page, edit } = await searchParams;
  const pageNumber = Number(page);
  const data = await getAdminExamList(Number.isFinite(pageNumber) && pageNumber > 0 ? pageNumber : 1);

  return <AdminExamTable data={data} initialSelectMode={edit === "1"} />;
}

export default function AdminExamsPage({ searchParams }: AdminExamsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-sm text-slate-500">Memuat daftar ujian...</div>
      }
    >
      <AdminExamsContent searchParams={searchParams} />
    </Suspense>
  );
}
