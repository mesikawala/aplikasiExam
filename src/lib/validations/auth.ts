import { z } from "zod";

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Nama minimal 3 karakter.")
    .max(100, "Nama maksimal 100 karakter."),
  password: z
    .string()
    .min(6, "Token minimal 6 karakter.")
    .max(128, "Token maksimal 128 karakter."),
});

export type LoginInput = z.infer<typeof loginSchema>;
