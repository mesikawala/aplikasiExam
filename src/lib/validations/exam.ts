import { z } from "zod";

const questionSchema = z.object({
  prompt: z.string().trim().min(1).max(10_000),
  options: z.array(z.object({
    label: z.enum(["A", "B", "C", "D", "E"]),
    content: z.string().trim().min(1).max(5_000),
  })).min(4).max(5),
  correctLabel: z.enum(["A", "B", "C", "D", "E"]).nullable(),
});

export const createExamSchema = z.object({
  title: z.string().trim().min(3, "Judul ujian minimal 3 karakter.").max(120),
  subjectId: z.string().min(1),
  teacherId: z.string().optional(),
  grade: z.enum(["X", "XI", "XII"]),
  majorCodes: z.array(z.enum(["RPL", "AKL"]))
    .min(1, "Pilih minimal satu jurusan.")
    .max(2, "Maksimal dua jurusan dapat dipilih.")
    .refine((codes) => new Set(codes).size === codes.length, "Pilihan jurusan tidak boleh duplikat."),
  startAtLocal: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Pilih tanggal dan jam ujian."),
  durationMinutes: z.number().int().min(10).max(240),
  questions: z.array(questionSchema).min(1, "File belum berisi soal.").max(100),
});

export type CreateExamInput = z.infer<typeof createExamSchema>;
