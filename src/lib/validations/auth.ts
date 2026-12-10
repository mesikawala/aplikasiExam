import { z } from "zod";

export const loginSchema = z.object({
  accountType: z.enum(["STUDENT", "TEACHER", "ADMIN", "AUTO"]),
  identifier: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter.")
    .max(100, "Nama maksimal 100 karakter."),
  nisn: z.string().trim().max(128, "Maksimal 128 karakter.").default(""),
  password: z
    .string()
    .trim()
    .max(128, "Token maksimal 128 karakter."),
}).superRefine((value, context) => {
  if (value.accountType === "STUDENT") {
    if (!/^\d{4,20}$/.test(value.nisn)) {
      context.addIssue({ code: "custom", path: ["nisn"], message: "NISN harus berupa 4–20 digit angka." });
    }
    if (value.password.length < 6) {
      context.addIssue({ code: "custom", path: ["password"], message: "Token kelas minimal 6 karakter." });
    }
  }
  if (value.accountType === "TEACHER" && !/^[a-zA-Z0-9]{6,32}$/.test(value.nisn)) {
    context.addIssue({ code: "custom", path: ["nisn"], message: "Token guru harus berisi 6–32 huruf atau angka." });
  }
  if (value.accountType === "TEACHER" && value.password && value.password.length < 6) {
    context.addIssue({ code: "custom", path: ["password"], message: "Token kelas minimal 6 karakter." });
  }
  if (value.accountType === "AUTO" && !/^\d{4,20}$/.test(value.nisn) && !/^[a-zA-Z0-9]{6,32}$/.test(value.nisn)) {
    context.addIssue({ code: "custom", path: ["nisn"], message: "Isi NISN atau token guru yang valid." });
  }
  if (value.accountType === "AUTO" && value.password && value.password.length < 6) {
    context.addIssue({ code: "custom", path: ["password"], message: "Token kelas minimal 6 karakter." });
  }
  if (value.accountType === "ADMIN" && value.password.length < 6) {
    context.addIssue({ code: "custom", path: ["password"], message: "Token login minimal 6 karakter." });
  }
});

export type LoginInput = z.infer<typeof loginSchema>;
