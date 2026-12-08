import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminExamCreateForm } from "@/components/dashboard/admin-exam-create-form";
import { CURRENT_SEMESTER_LABEL } from "@/config/academic-period";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export const metadata = { title: "Buat Ujian Guru" };

async function AddTeacherExamContent() {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "TEACHER") redirect("/unauthorized");

  if (!isDatabaseConfigured()) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <h1 className="text-3xl font-medium tracking-tight text-slate-900">Buat Ujian</h1>
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Database belum dikonfigurasi. Ujian harus disimpan ke database agar dapat dijadwalkan untuk siswa.
        </p>
      </div>
    );
  }

  try {
    const [activeYear, teacher] = await Promise.all([
      prisma.academicYear.findFirst({ where: { isActive: true }, select: { name: true } }),
      prisma.teacher.findUnique({
        where: { userId: user.id },
        select: {
          id: true,
          subjects: {
            where: { subject: { isActive: true } },
            select: { subject: { select: { id: true, name: true } } },
          },
        },
      }),
    ]);

    if (!teacher) {
      return (
        <div className="mx-auto max-w-3xl space-y-4">
          <h1 className="text-3xl font-medium tracking-tight text-slate-900">Buat Ujian</h1>
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            Profil guru belum terhubung. Hubungi admin sekolah.
          </p>
        </div>
      );
    }

    return (
      <AdminExamCreateForm
        mode="TEACHER"
        teacherId={teacher.id}
        academicYearName={activeYear?.name ?? null}
        semesterLabel={CURRENT_SEMESTER_LABEL}
        subjects={teacher.subjects.map((assignment) => assignment.subject)}
        teachers={[]}
      />
    );
  } catch (error) {
    console.error("[TeacherExamCreatePage] Gagal memuat pilihan ujian:", error);
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <h1 className="text-3xl font-medium tracking-tight text-slate-900">Buat Ujian</h1>
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          Mata pelajaran dan tahun ajaran aktif belum dapat dimuat. Periksa koneksi database atau hubungi admin.
        </p>
      </div>
    );
  }
}

export default function AddTeacherExamPage() {
  return (
    <Suspense fallback={<div className="py-10 text-sm text-slate-500" role="status" aria-live="polite">Memuat form ujian...</div>}>
      <AddTeacherExamContent />
    </Suspense>
  );
}
