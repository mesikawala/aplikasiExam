import type { Prisma } from "@prisma/client";
import { GRADE_TO_LEVEL, MAJOR_NAMES } from "@/config/classes";

export async function ensureClassRecord(
  tx: Prisma.TransactionClient,
  grade: "X" | "XI" | "XII",
  majorCode: "RPL" | "AKL"
) {
  let academicYear = await tx.academicYear.findFirst({
    where: { isActive: true },
  });

  if (!academicYear) {
    academicYear = await tx.academicYear.upsert({
      where: { name: "2026/2027" },
      update: { isActive: true },
      create: {
        name: "2026/2027",
        startDate: new Date("2026-07-13"),
        endDate: new Date("2027-06-25"),
        isActive: true,
      },
    });
  }

  const major = await tx.major.upsert({
    where: { code: majorCode },
    update: {},
    create: {
      code: majorCode,
      name: MAJOR_NAMES[majorCode],
    },
  });

  const className = `${grade} ${majorCode}`;
  const gradeLevel = GRADE_TO_LEVEL[grade];

  const classRecord = await tx.class.upsert({
    where: {
      name_academicYearId: {
        name: className,
        academicYearId: academicYear.id,
      },
    },
    update: {
      majorId: major.id,
      gradeLevel,
    },
    create: {
      name: className,
      gradeLevel,
      majorId: major.id,
      academicYearId: academicYear.id,
    },
  });

  return { academicYear, major, classRecord, className };
}

