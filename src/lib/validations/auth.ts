import { z } from "zod";

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Email atau username minimal 3 karakter.")
    .max(100, "Email atau username maksimal 100 karakter."),
  password: z
    .string()
    .min(6, "Kata sandi minimal 6 karakter.")
    .max(128, "Kata sandi maksimal 128 karakter."),
});

export type LoginInput = z.infer<typeof loginSchema>;

