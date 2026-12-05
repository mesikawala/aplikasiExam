import { ROLE_HOME_PATH } from "@/config/navigation";
import { DEMO_ACCOUNTS } from "@/data/mock-data";
import { verifyPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/prisma";
import type { AuthResult, SessionUser, UserRole } from "@/types/auth";

/**
 * Authenticates a user by email or username and password.
 * Uses PostgreSQL via Prisma when ENABLE_DB_AUTH="true", and safely uses
 * Phase 1 bcrypt-verified dummy accounts otherwise.
 */
export async function authenticateUser(
  identifier: string,
  password: string
): Promise<AuthResult> {
  const normalized = identifier.trim().toLowerCase();

  if (process.env.ENABLE_DB_AUTH === "true") {
    try {
      const dbUser = await prisma.user.findFirst({
        where: {
          isActive: true,
          OR: [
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
          message: "Email/username atau kata sandi tidak sesuai.",
        };
      }

      const valid = await verifyPassword(password, dbUser.passwordHash);
      if (!valid) {
        return {
          success: false,
          message: "Email/username atau kata sandi tidak sesuai.",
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
      console.error("[AuthService] Gagal terhubung ke PostgreSQL:", error);
      return {
        success: false,
        message:
          "Koneksi database belum siap. Pastikan PostgreSQL aktif atau nonaktifkan ENABLE_DB_AUTH untuk mode demo Tahap 1.",
      };
    }
  }

  const demoMatch = DEMO_ACCOUNTS.find(
    (entry) =>
      entry.user.email.toLowerCase() === normalized ||
      entry.user.username.toLowerCase() === normalized
  );

  if (!demoMatch) {
    return {
      success: false,
      message: "Email/username atau kata sandi tidak sesuai.",
    };
  }

  const isPasswordValid = await verifyPassword(password, demoMatch.passwordHash);
  if (!isPasswordValid) {
    return {
      success: false,
      message: "Email/username atau kata sandi tidak sesuai.",
    };
  }

  return {
    success: true,
    message: "Login berhasil.",
    user: demoMatch.user,
    redirectTo: ROLE_HOME_PATH[demoMatch.user.role],
  };
}

