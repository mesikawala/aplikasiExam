import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  TeacherViolationAccessMessage,
  TeacherViolationsDashboard,
} from "@/components/dashboard/teacher-violations-dashboard";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { getClassViolationRows } from "@/lib/violations/teacher-data";

export const metadata = { title: "Pelanggaran Ujian" };

async function TeacherViolationsContent() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "TEACHER") redirect("/unauthorized");

  if (!session.classAccessId || !session.classAccessTokenExpiresAt) {
    return (
      <TeacherViolationAccessMessage
        title="Token kelas diperlukan"
        message="Keluar dari akun, lalu masuk kembali dengan token guru pada kolom NISN dan token kelas pada kolom Token."
      />
    );
  }
  if (!isDatabaseConfigured()) {
    return <TeacherViolationAccessMessage title="Database tidak tersedia" message="Penugasan dan riwayat pelanggaran belum dapat dimuat. Coba kembali setelah koneksi database pulih." />;
  }

  try {
    const tokenVersion = new Date(session.classAccessTokenExpiresAt);
    const [teacherUser, assignedClass] = await Promise.all([
      prisma.user.findFirst({
        where: { id: session.id, role: "TEACHER", isActive: true },
        select: { id: true },
      }),
      prisma.class.findFirst({
        where: {
          id: session.classAccessId,
          academicYear: { isActive: true },
          examTokenHash: { not: null },
          examTokenExpiresAt: tokenVersion,
        },
        select: { id: true, name: true, examTokenExpiresAt: true },
      }),
    ]);
    if (!teacherUser) {
      return <TeacherViolationAccessMessage title="Akun guru tidak aktif" message="Hubungi admin sekolah untuk memeriksa status akun guru ini." />;
    }
    if (!assignedClass) {
      return <TeacherViolationAccessMessage title="Akses pengawas perlu diperbarui" message="Token kelas telah direset. Keluar dari akun dan login kembali dengan token terbaru dari admin." />;
    }

    const violations = await getClassViolationRows(assignedClass.id);

    return (
      <TeacherViolationsDashboard
        teacherName={session.fullName}
        className={assignedClass.name}
        initialViolations={violations}
      />
    );
  } catch (error) {
    console.error("[TeacherViolationsPage] Gagal memuat akses kelas:", error);
    return <TeacherViolationAccessMessage title="Data belum dapat dimuat" message="Token kelas dan riwayat pelanggaran belum dapat dimuat. Coba buka halaman ini kembali." />;
  }
}

export default function TeacherViolationsPage() {
  return (
    <Suspense fallback={<div className="py-10 text-sm text-slate-500">Memuat pelanggaran ujian…</div>}>
      <TeacherViolationsContent />
    </Suspense>
  );
}
