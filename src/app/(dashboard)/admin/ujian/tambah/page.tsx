import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminExamCreateForm } from "@/components/dashboard/admin-exam-create-form";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { CURRENT_SEMESTER_LABEL } from "@/config/academic-period";

export const metadata = { title: "Tambah Ujian" };

async function AddAdminExamContent() {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/unauthorized");

  if (!isDatabaseConfigured()) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <h1 className="text-3xl font-medium tracking-tight text-slate-900">Tambah Ujian</h1>
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Database belum dikonfigurasi. Ujian perlu disimpan ke database agar dapat dijadwalkan untuk siswa.
        </p>
      </div>
    );
  }

  try {
    const activeYear = await prisma.academicYear.findFirst({
      where: { isActive: true },
      select: { name: true },
    });
    const [subjects, teachers] = await Promise.all([
      prisma.subject.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
      prisma.teacher.findMany({
        where: { OR: [{ userId: null }, { user: { isActive: true } }] },
        include: { user: { select: { fullName: true } } },
        orderBy: { fullName: "asc" },
      }),
    ]);

    return (
      <AdminExamCreateForm
        academicYearName={activeYear?.name ?? null}
        semesterLabel={CURRENT_SEMESTER_LABEL}
        subjects={subjects}
        teachers={teachers.map((teacher) => ({
          id: teacher.id,
          name: teacher.fullName ?? teacher.user?.fullName ?? "Guru",
        }))}
      />
    );
  } catch (error) {
    console.error("[AdminExamCreatePage] Gagal memuat pilihan ujian:", error);
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <h1 className="text-3xl font-medium tracking-tight text-slate-900">Tambah Ujian</h1>
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          Data kelas, guru, dan mata pelajaran belum dapat dimuat. Periksa koneksi database dan tahun ajaran aktif.
        </p>
      </div>
    );
  }
}

export default function AddAdminExamPage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-sm text-slate-500" role="status" aria-live="polite">
          Memuat form ujian...
        </div>
      }
    >
      <AddAdminExamContent />
    </Suspense>
  );
}
