import { z } from "zod";

export const createStudentSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Nama siswa minimal 2 karakter.")
    .max(100, "Nama siswa maksimal 100 karakter."),
  seatNumber: z
    .string()
    .trim()
    .min(3, "Nomor bangku minimal 3 karakter (contoh: 03-186-043-6).")
    .max(30, "Nomor bangku maksimal 30 karakter.")
    .regex(
      /^[A-Za-z0-9-]+$/,
      "Nomor bangku hanya boleh berisi huruf, angka, dan tanda hubung (-)."
    ),
  nisn: z
    .string()
    .trim()
    .min(4, "NISN minimal 4 digit.")
    .max(20, "NISN maksimal 20 digit.")
    .regex(/^\d+$/, "NISN hanya boleh berisi angka."),
  grade: z.enum(["X", "XI", "XII"], {
    message: "Pilih tingkat kelas (X, XI, atau XII).",
  }),
  majorCode: z.enum(["RPL", "AKL"], {
    message: "Pilih jurusan (RPL atau AKL).",
  }),
});

export const updateStudentSchema = createStudentSchema.extend({
  seatNumber: z
    .string()
    .trim()
    .max(30, "Nomor bangku maksimal 30 karakter.")
    .regex(/^[A-Za-z0-9-]*$/, "Nomor bangku hanya boleh berisi huruf, angka, dan tanda hubung (-).")
    .refine(
      (value) => value.length === 0 || value.length >= 3,
      "Nomor bangku minimal 3 karakter."
    ),
});

export type CreateStudentInput = z.infer<typeof createStudentSchema>;
export type UpdateStudentInput = z.infer<typeof updateStudentSchema>;

