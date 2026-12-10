import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminExamTable } from "@/components/dashboard/admin-exam-table";
import { getCurrentSession } from "@/lib/auth/session";
import { getTeacherExamList } from "@/lib/db/queries";

export const metadata = { title: "Kelola Ujian Guru" };

interface TeacherExamsPageProps {
  searchParams: Promise<{ page?: string; edit?: string }>;
}

async function TeacherExamsContent({ searchParams }: TeacherExamsPageProps) {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "TEACHER") redirect("/unauthorized");

  const { page, edit } = await searchParams;
  const pageNumber = Number(page);
  const data = await getTeacherExamList(
    user.id,
    Number.isFinite(pageNumber) && pageNumber > 0 ? pageNumber : 1
  );

  return (
    <AdminExamTable
      data={data}
      initialSelectMode={edit === "1"}
      basePath="/guru/ujian"
      createLabel="Buat ujian"
      description="Unggah soal, atur peserta dan jadwal, lalu terbitkan ujian untuk siswa."
    />
  );
}

export default function TeacherExamsPage({ searchParams }: TeacherExamsPageProps) {
  return (
    <Suspense fallback={<div className="py-10 text-sm text-slate-500">Memuat daftar ujian...</div>}>
      <TeacherExamsContent searchParams={searchParams} />
    </Suspense>
  );
}
