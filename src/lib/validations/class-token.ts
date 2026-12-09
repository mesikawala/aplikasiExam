import { z } from "zod";

export const classTokenSchema = z.object({
  grade: z.enum(["X", "XI", "XII"], {
    message: "Tingkat kelas tidak valid.",
  }),
  majorCode: z.enum(["RPL", "AKL"], {
    message: "Kode jurusan tidak valid.",
  }),
});

export type ClassTokenInput = z.infer<typeof classTokenSchema>;

