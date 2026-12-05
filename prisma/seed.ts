import { PrismaClient, Role, SemesterType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const tokenHash = await bcrypt.hash("111111", 10);

  // 1. Bersihkan seluruh data ujian, guru, dan siswa
  await prisma.result.deleteMany();
  await prisma.studentAnswer.deleteMany();
  await prisma.examAttempt.deleteMany();
  await prisma.option.deleteMany();
  await prisma.question.deleteMany();
  await prisma.examination.deleteMany();
  await prisma.teacherSubject.deleteMany();
  await prisma.class.updateMany({ data: { homeroomTeacherId: null } });
  await prisma.student.deleteMany();
  await prisma.teacher.deleteMany();
  await prisma.user.deleteMany({
    where: {
      role: { in: [Role.TEACHER, Role.STUDENT] },
    },
  });

  // Hapus akun admin lama yang bukan pengawasUjian522
  await prisma.user.deleteMany({
    where: {
      role: Role.ADMIN,
      username: { not: "pengawasUjian522" },
    },
  });

  // 2. Pastikan struktur tahun ajaran & semester aktif tetap tersedia
  const academicYear = await prisma.academicYear.upsert({
    where: { name: "2026/2027" },
    update: { isActive: true },
    create: {
      name: "2026/2027",
      startDate: new Date("2026-07-13"),
      endDate: new Date("2027-06-25"),
      isActive: true,
    },
  });

  await prisma.semester.upsert({
    where: {
      academicYearId_type: {
        academicYearId: academicYear.id,
        type: SemesterType.ODD,
      },
    },
    update: { isActive: true },
    create: {
      academicYearId: academicYear.id,
      type: SemesterType.ODD,
      name: "Semester Ganjil 2026/2027",
      isActive: true,
    },
  });

  // 3. Buat / perbarui akun Admin: pengawasUjian522 dengan token 111111
  const adminUser = await prisma.user.upsert({
    where: { username: "pengawasUjian522" },
    update: {
      fullName: "pengawasUjian522",
      email: "pengawasujian522@edutest.sch.id",
      passwordHash: tokenHash,
      isActive: true,
      role: Role.ADMIN,
    },
    create: {
      email: "pengawasujian522@edutest.sch.id",
      username: "pengawasUjian522",
      fullName: "pengawasUjian522",
      passwordHash: tokenHash,
      role: Role.ADMIN,
      admin: {
        create: {
          position: "Pengawas Ujian & Admin CBT",
        },
      },
    },
  });

  const [totalUsers, totalAdmins, totalTeachers, totalStudents] =
    await Promise.all([
      prisma.user.count(),
      prisma.admin.count(),
      prisma.teacher.count(),
      prisma.student.count(),
    ]);

  console.log("Sinkronisasi Supabase selesai:", {
    adminUsername: adminUser.username,
    adminFullName: adminUser.fullName,
    totalUsers,
    totalAdmins,
    totalTeachers,
    totalStudents,
  });
}

main()
  .catch((error) => {
    console.error("Seed gagal:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
