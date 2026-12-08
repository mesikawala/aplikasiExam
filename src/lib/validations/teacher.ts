import { z } from "zod";

export const teacherProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Nama guru minimal 2 karakter.")
    .max(100, "Nama guru maksimal 100 karakter."),
  nuptk: z
    .string()
    .trim()
    .min(4, "NUPTK minimal 4 karakter.")
    .max(32, "NUPTK maksimal 32 karakter.")
    .regex(
      /^(?=.*[A-Za-z0-9])[A-Za-z0-9.-]+$/,
      "NUPTK hanya boleh berisi huruf, angka, titik, dan tanda hubung."
    ),
  phone: z
    .string()
    .trim()
    .max(30, "Nomor telepon maksimal 30 karakter.")
    .optional()
    .default(""),
  subjectIds: z.array(z.string().min(1)).max(30).default([]),
  classId: z.string().trim().optional().default(""),
});

export const createTeacherSchema = teacherProfileSchema.extend({
  token: z
    .string()
    .trim()
    .regex(
      /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{10}$/,
      "Klik Acak Token terlebih dahulu."
    ),
});

export type CreateTeacherInput = z.infer<typeof createTeacherSchema>;
export type TeacherProfileInput = z.infer<typeof teacherProfileSchema>;
