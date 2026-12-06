import { ROLE_HOME_PATH } from "@/config/navigation";
import { DEMO_ACCOUNTS } from "@/data/mock-data";
import { verifyPassword } from "@/lib/auth/password";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import type { AuthResult, SessionUser, UserRole } from "@/types/auth";

/**
 * Authenticates Admin/Teacher (Nama + Token) or Student (Nama + NISN + Token Kelas).
 */
export async function authenticateUser(
  identifier: string,
  password: string,
  nisn?: string
): Promise<AuthResult> {
  const normalizedName = identifier.trim().toLowerCase();
  const normalizedNisn = nisn?.trim() ?? "";

  if (isDatabaseConfigured()) {
    try {
      // Jalur Login Siswa: wajib menggunakan Nama + NISN unik + Token Kelas aktif
      if (normalizedNisn.length > 0) {
        const student = await prisma.student.findUnique({
          where: { nisn: normalizedNisn },
          include: {
            user: true,
            class: true,
          },
        });

        if (
          !student ||
          !student.user.isActive ||
          student.user.fullName.trim().toLowerCase() !== normalizedName
        ) {
          return {
            success: false,
            message: "Nama, NISN, atau token kelas tidak sesuai.",
          };
        }

        const classTokenHash = student.class.examTokenHash;
        const classTokenExpiresAt = student.class.examTokenExpiresAt;
        if (
          !classTokenHash ||
          !classTokenExpiresAt ||
          classTokenExpiresAt.getTime() <= Date.now()
        ) {
          return {
            success: false,
            message:
              "Token kelas belum dibuat atau sudah kedaluwarsa. Minta token terbaru kepada pengawas.",
          };
        }

        const isTokenValid = await verifyPassword(
          password.trim().toUpperCase(),
          classTokenHash
        );
        if (!isTokenValid) {
          return {
            success: false,
            message: "Nama, NISN, atau token kelas tidak sesuai.",
          };
        }

        const sessionUser: SessionUser = {
          id: student.user.id,
          email: student.user.email,
          username: student.user.username,
          fullName: student.user.fullName,
          role: "STUDENT",
          identifierLabel: "NISN",
          identifierValue: student.nisn ?? student.nis,
          classLabel: student.class.name,
        };

        return {
          success: true,
          message: "Login berhasil.",
          user: sessionUser,
          redirectTo: ROLE_HOME_PATH.STUDENT,
        };
      }

      // Jalur Login Admin / Guru: Nama / Username / Email + Token akun
      const staffUser = await prisma.user.findFirst({
        where: {
          isActive: true,
          role: { in: ["ADMIN", "TEACHER"] },
          OR: [
            { fullName: { equals: normalizedName, mode: "insensitive" } },
            { email: { equals: normalizedName, mode: "insensitive" } },
            { username: { equals: normalizedName, mode: "insensitive" } },
          ],
        },
        include: {
          admin: true,
          teacher: true,
        },
      });

      if (!staffUser) {
        return {
          success: false,
          message:
            "Akun tidak ditemukan. Jika Anda siswa, pastikan kolom NISN ikut diisi.",
        };
      }

      const valid = await verifyPassword(password, staffUser.passwordHash);
      if (!valid) {
        return {
          success: false,
          message: "Nama atau token tidak sesuai.",
        };
      }

      const role = staffUser.role as UserRole;
      let identifierLabel = "Akun";
      let identifierValue = staffUser.username;

      if (role === "ADMIN" && staffUser.admin) {
        identifierLabel = "Jabatan";
        identifierValue = staffUser.admin.position;
      } else if (role === "TEACHER" && staffUser.teacher) {
        identifierLabel = "NIP";
        identifierValue = staffUser.teacher.nip;
      }

      const sessionUser: SessionUser = {
        id: staffUser.id,
        email: staffUser.email,
        username: staffUser.username,
        fullName: staffUser.fullName,
        role,
        identifierLabel,
        identifierValue,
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

  // Mode Fallback Demo (hanya aktif saat DATABASE_URL belum dikonfigurasi)
  if (normalizedNisn.length > 0) {
    return {
      success: false,
      message:
        "Login siswa membutuhkan database Supabase aktif dan token kelas dari Admin.",
    };
  }

  const demoMatch = DEMO_ACCOUNTS.find(
    (entry) =>
      entry.user.fullName.toLowerCase() === normalizedName ||
      entry.user.email.toLowerCase() === normalizedName ||
      entry.user.username.toLowerCase() === normalizedName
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
