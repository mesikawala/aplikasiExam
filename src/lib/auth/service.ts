import { ROLE_HOME_PATH } from "@/config/navigation";
import { DEMO_ACCOUNTS } from "@/data/mock-data";
import { verifyPassword } from "@/lib/auth/password";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import type { AuthResult, SessionUser, UserRole } from "@/types/auth";

/**
 * Authenticates a user by email or username and password.
 * Automatically queries Supabase PostgreSQL via Prisma when DATABASE_URL is configured,
 * and falls back to Phase 1 demo accounts when DATABASE_URL is still a placeholder.
 */
export async function authenticateUser(
  identifier: string,
  password: string
): Promise<AuthResult> {
  const normalized = identifier.trim().toLowerCase();

  if (isDatabaseConfigured()) {
    try {
      const dbUser = await prisma.user.findFirst({
        where: {
          isActive: true,
          OR: [
            { fullName: { equals: normalized, mode: "insensitive" } },
            { email: { equals: normalized, mode: "insensitive" } },
            { username: { equals: normalized, mode: "insensitive" } },
          ],
        },
        include: {
          admin: true,
          teacher: true,
          student: {
            include: { class: true },
          },
        },
      });

      if (!dbUser) {
        return {
          success: false,
          message: "Nama atau token tidak sesuai.",
        };
      }

      const valid = await verifyPassword(password, dbUser.passwordHash);
      if (!valid) {
        return {
          success: false,
          message: "Nama atau token tidak sesuai.",
        };
      }

      const role = dbUser.role as UserRole;
      let identifierLabel = "Akun";
      let identifierValue = dbUser.username;
      let classLabel: string | undefined;

      if (role === "ADMIN" && dbUser.admin) {
        identifierLabel = "Jabatan";
        identifierValue = dbUser.admin.position;
      } else if (role === "TEACHER" && dbUser.teacher) {
        identifierLabel = "NIP";
        identifierValue = dbUser.teacher.nip;
      } else if (role === "STUDENT" && dbUser.student) {
        identifierLabel = "NIS";
        identifierValue = dbUser.student.nis;
        classLabel = dbUser.student.class?.name;
      }

      const sessionUser: SessionUser = {
        id: dbUser.id,
        email: dbUser.email,
        username: dbUser.username,
        fullName: dbUser.fullName,
        role,
        identifierLabel,
        identifierValue,
        classLabel,
      };

      return {
        success: true,
        message: "Login berhasil.",
        user: sessionUser,
        redirectTo: ROLE_HOME_PATH[role],
      };
    } catch (error) {
      console.error("[AuthService] Gagal terhubung ke Supabase:", error);
      return {
        success: false,
        message:
          "Gagal terhubung ke database Supabase. Pastikan DATABASE_URL benar dan tabel sudah di-push.",
      };
    }
  }

  const demoMatch = DEMO_ACCOUNTS.find(
    (entry) =>
      entry.user.fullName.toLowerCase() === normalized ||
      entry.user.email.toLowerCase() === normalized ||
      entry.user.username.toLowerCase() === normalized
  );

  if (!demoMatch) {
    return {
      success: false,
      message: "Nama atau token tidak sesuai.",
    };
  }

  const isPasswordValid = await verifyPassword(password, demoMatch.passwordHash);
  if (!isPasswordValid) {
    return {
      success: false,
      message: "Nama atau token tidak sesuai.",
    };
  }

  return {
    success: true,
    message: "Login berhasil.",
    user: demoMatch.user,
    redirectTo: ROLE_HOME_PATH[demoMatch.user.role],
  };
}
