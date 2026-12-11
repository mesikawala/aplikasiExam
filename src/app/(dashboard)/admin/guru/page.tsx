import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminTeacherTable } from "@/components/dashboard/admin-teacher-table";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export const metadata = {
  title: "Guru",
};

async function AdminTeachersContent() {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/unauthorized");

  if (!isDatabaseConfigured()) {
    return (
      <AdminTeacherTable
        teachers={[]}
        subjects={[]}
        classes={[]}
        databaseReady={false}
      />
    );
  }

  try {
    const [teacherRecords, subjectRecords, classRecords] = await Promise.all([
      prisma.teacher.findMany({
        select: {
          id: true,
          fullName: true,
          nuptk: true,
          phone: true,
          user: { select: { fullName: true, email: true } },
          subjects: { select: { subjectId: true, subject: { select: { name: true } } } },
          homeroomClasses: { select: { id: true, name: true } },
        },
        orderBy: { fullName: "asc" },
      }),
      prisma.subject.findMany({
        where: { isActive: true },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
      prisma.class.findMany({
        where: { academicYear: { isActive: true } },
        select: { id: true, name: true, homeroomTeacherId: true },
        orderBy: [{ gradeLevel: "asc" }, { name: "asc" }],
      }),
    ]);

    return (
      <AdminTeacherTable
        teachers={teacherRecords.map((teacher) => ({
          id: teacher.id,
          fullName: teacher.fullName ?? teacher.user?.fullName ?? "Nama belum diisi",
          email: teacher.user?.email && teacher.nuptk
            ? teacher.user.email === `guru.${teacher.nuptk.toLowerCase().replace(/[^a-z0-9]/g, "")}@edutest.sch.id`
              ? ""
              : teacher.user.email
            : teacher.user?.email ?? "",
          nuptk: teacher.nuptk,
          phone: teacher.phone ?? "",
          subjectIds: teacher.subjects.map((item) => item.subjectId),
          subjects: teacher.subjects.map((item) => item.subject.name),
          homeroomClass:
            teacher.homeroomClasses.map((item) => item.name).join(", ") || null,
          homeroomClassId:
            classRecords.find((item) => item.homeroomTeacherId === teacher.id)?.id ?? "",
        }))}
        subjects={subjectRecords}
        classes={classRecords}
        databaseReady
      />
    );
  } catch (error) {
    console.error("[AdminTeachersPage] Gagal memuat data guru:", error);
    return (
      <AdminTeacherTable
        teachers={[]}
        subjects={[]}
        classes={[]}
        databaseReady
        loadError="Data guru belum dapat dimuat. Pastikan perubahan struktur database sudah diterapkan."
      />
    );
  }
}

export default function AdminTeachersPage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-sm text-slate-500">Memuat tabel Guru...</div>
      }
    >
      <AdminTeachersContent />
    </Suspense>
  );
}
