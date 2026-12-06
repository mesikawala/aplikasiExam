import { z } from "zod";

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Nama minimal 3 karakter.")
    .max(100, "Nama maksimal 100 karakter."),
  nisn: z
    .string()
    .trim()
    .max(20, "NISN maksimal 20 digit.")
    .refine(
      (val) => val.length === 0 || /^\d{4,20}$/.test(val),
      "NISN harus berupa 4–20 digit angka."
    )
    .optional(),
  password: z
    .string()
    .trim()
    .min(6, "Token minimal 6 karakter.")
    .max(128, "Token maksimal 128 karakter."),
});

export type LoginInput = z.infer<typeof loginSchema>;
