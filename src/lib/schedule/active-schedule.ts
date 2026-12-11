import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import type { SchoolScheduleData, ScheduleRow } from "@/lib/schedule/types";

export async function getActiveSchoolSchedule(): Promise<SchoolScheduleData | null> {
  if (!isDatabaseConfigured()) return null;
  try {
    const schedule = await prisma.schoolSchedule.findUnique({
      where: { id: "active" },
      select: { title: true, dateRange: true, sourceFileName: true, rows: true },
    });
    if (!schedule || !Array.isArray(schedule.rows)) return null;
    return {
      title: schedule.title,
      dateRange: schedule.dateRange,
      sourceFileName: schedule.sourceFileName,
      rows: schedule.rows as unknown as ScheduleRow[],
    };
  } catch (error) {
    console.error("[SchoolSchedule] Gagal memuat jadwal aktif:", error);
    return null;
  }
}
