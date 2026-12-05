import { PrismaClient, Role, SemesterType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("EduTest123!", 10);

  const majorRpl = await prisma.major.upsert({
    where: { code: "RPL" },
    update: {},
    create: {
      code: "RPL",
      name: "Rekayasa Perangkat Lunak",
      description: "Kompetensi keahlian pengembangan perangkat lunak dan web.",
    },
  });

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

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@edutest.sch.id" },
    update: {},
    create: {
      email: "admin@edutest.sch.id",
      username: "admin",
      fullName: "Hendra Wijaya, S.Kom.",
      passwordHash,
      role: Role.ADMIN,
      admin: {
        create: {
          nip: "198001012008011001",
          position: "Kepala Tata Usaha & Admin CBT",
        },
      },
    },
  });

  const teacherUser = await prisma.user.upsert({
    where: { email: "guru@edutest.sch.id" },
    update: {},
    create: {
      email: "guru@edutest.sch.id",
      username: "guru",
      fullName: "Budi Santoso, S.Pd., M.Kom.",
      passwordHash,
      role: Role.TEACHER,
      teacher: {
        create: {
          nip: "198405122010011014",
          bio: "Guru Pemrograman Web dan Basis Data.",
        },
      },
    },
    include: { teacher: true },
  });

  const classXiiRpl1 = await prisma.class.upsert({
    where: {
      name_academicYearId: {
        name: "XII RPL 1",
        academicYearId: academicYear.id,
      },
    },
    update: {},
    create: {
      name: "XII RPL 1",
      gradeLevel: 12,
      majorId: majorRpl.id,
      academicYearId: academicYear.id,
      homeroomTeacherId: teacherUser.teacher?.id,
    },
  });

  const studentUser = await prisma.user.upsert({
    where: { email: "siswa@edutest.sch.id" },
    update: {},
    create: {
      email: "siswa@edutest.sch.id",
      username: "siswa",
      fullName: "Nadia Putri Maharani",
      passwordHash,
      role: Role.STUDENT,
      student: {
        create: {
          nis: "202410042",
          nisn: "0081234567",
          classId: classXiiRpl1.id,
          majorId: majorRpl.id,
        },
      },
    },
  });

  console.log("Seed selesai:", {
    admin: adminUser.email,
    teacher: teacherUser.email,
    student: studentUser.email,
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

