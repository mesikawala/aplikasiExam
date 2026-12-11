import { z } from "zod";

const scheduleRowSchema = z.object({
  day: z.string().trim().min(1).max(24),
  date: z.string().trim().max(80),
  time: z.string().regex(/^\d{1,2}:\d{2}–\d{1,2}:\d{2}$/),
  subjects: z.array(z.object({
    name: z.string().trim().min(1).max(180),
    classes: z.string().trim().max(80).optional(),
  })).min(1).max(20),
  supervisors: z.array(z.object({
    room: z.number().int().min(1).max(20),
    teacher: z.string().trim().min(1).max(180),
  })).max(20),
  isBreak: z.boolean().optional(),
});

export const schoolScheduleSchema = z.object({
  title: z.string().trim().min(1).max(100).default("Jadwal Ujian"),
  dateRange: z.string().trim().min(1).max(160),
  sourceFileName: z.string().trim().min(1).max(180),
  rows: z.array(scheduleRowSchema).min(1).max(200),
});

export type SchoolScheduleInput = z.infer<typeof schoolScheduleSchema>;
