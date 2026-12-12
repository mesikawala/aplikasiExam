import { ROLE_HOME_PATH } from "@/config/navigation";
import { DEMO_ACCOUNTS } from "@/data/mock-data";
import { verifyPassword } from "@/lib/auth/password";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import type { AuthResult, SessionUser, UserRole } from "@/types/auth";

async function authenticateStudent(
  exactName: string,
  nisn: string,
  classToken: string,
): Promise<AuthResult> {
  const student = await prisma.student.findUnique({
    where: { nisn },
    include: { user: true, class: true },
  });

  if (!student || !student.user.isActive || student.user.fullName !== exactName) {
    return { success: false, message: "Nama, NISN, atau token kelas tidak sesuai." };
  }

  const isTestToken = isLocalTestClassTokenEnabled() && classToken.trim() === "111111";
  if (!isTestToken) {
    const tokenHash = student.class.examTokenHash;
    const expiresAt = student.class.examTokenExpiresAt;
    if (!tokenHash || !expiresAt || expiresAt.getTime() <= Date.now()) {
      return { success: false, message: "Token kelas belum dibuat atau sudah kedaluwarsa. Minta token terbaru kepada pengawas." };
    }
    if (!await verifyPassword(classToken.trim().toUpperCase(), tokenHash)) {
      return { success: false, message: "Nama, NISN, atau token kelas tidak sesuai." };
    }
  }

  const sessionUser: SessionUser = {
    id: student.user.id,
    email: student.user.email,
    username: student.user.username,
    fullName: student.user.fullName,
    avatarUrl: student.user.avatarUrl
      ? `/api/profile/avatar?v=${student.user.updatedAt.getTime()}`
      : null,
    role: "STUDENT",
    identifierLabel: "NISN",
    identifierValue: student.nisn ?? student.nis,
    classLabel: student.class.name,
  };
  return { success: true, message: "Login berhasil.", user: sessionUser, redirectTo: ROLE_HOME_PATH.STUDENT };
}

function isLocalTestClassTokenEnabled(): boolean {
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.VERCEL ||
    process.env.VERCEL_ENV ||
    process.env.ALLOW_TEST_CLASS_TOKEN !== "true"
  ) {
    return false;
  }

  try {
    const databaseUrl = new URL(process.env.DATABASE_URL ?? "");
    return ["localhost", "127.0.0.1", "::1"].includes(databaseUrl.hostname);
  } catch {
    return false;
  }
}

/**
 * Authenticates Admin/Teacher (Nama + Token) or Student (Nama + NISN + Token Kelas).
 */
export async function authenticateUser(
  identifier: string,
  password: string,
  nisn = "",
  accountType: "STUDENT" | "TEACHER" | "ADMIN" | "AUTO" = "STUDENT"
): Promise<AuthResult> {
  const normalizedName = identifier.trim().toLowerCase();
  const exactStudentName = identifier.trim();
  const normalizedNisn = nisn.trim();

  if (isDatabaseConfigured()) {
    try {
      // Jalur login siswa yang telah dikenali secara eksplisit.
      if (accountType === "STUDENT") {
        return await authenticateStudent(exactStudentName, normalizedNisn, password);
      }

      if (accountType === "TEACHER" || accountType === "AUTO") {
        const teacherCandidates = await prisma.user.findMany({
          where: {
            isActive: true,
            role: "TEACHER",
            fullName: { equals: exactStudentName, mode: "insensitive" },
          },
          include: { teacher: true },
        });
        const exactCandidates = teacherCandidates.filter(
          (candidate) => candidate.fullName === exactStudentName && candidate.teacher
        );
        let matchingTeacher: (typeof exactCandidates)[number] | null = null;
        for (const candidate of exactCandidates) {
          if (await verifyPassword(normalizedNisn.toUpperCase(), candidate.passwordHash)) {
            matchingTeacher = candidate;
            break;
          }
        }
        if (matchingTeacher?.teacher) {
          let classAccessId: string | undefined;
          let classAccessLabel: string | undefined;
          let classAccessTokenExpiresAt: string | undefined;

          if (password.trim()) {
            const activeClassTokens = await prisma.class.findMany({
              where: {
                academicYear: { isActive: true },
                examTokenHash: { not: null },
                examTokenExpiresAt: { gt: new Date() },
              },
              select: {
                id: true,
                name: true,
                examTokenHash: true,
                examTokenExpiresAt: true,
              },
            });
            let matchedClassToken: (typeof activeClassTokens)[number] | undefined;
            for (const classToken of activeClassTokens) {
              if (classToken.examTokenHash && await verifyPassword(password.trim().toUpperCase(), classToken.examTokenHash)) {
                matchedClassToken = classToken;
                break;
              }
            }
            if (!matchedClassToken?.examTokenExpiresAt) {
              if (!activeClassTokens.length) {
                return { success: false, message: "Token kelas belum dibuat atau sudah kedaluwarsa. Minta token terbaru kepada admin." };
              }
              return { success: false, message: "Token kelas tidak sesuai." };
            }
            if (!matchedClassToken.examTokenHash) {
              return { success: false, message: "Token kelas belum dibuat atau sudah kedaluwarsa. Minta token terbaru kepada admin." };
            }
            classAccessId = matchedClassToken.id;
            classAccessLabel = matchedClassToken.name;
            classAccessTokenExpiresAt = matchedClassToken.examTokenExpiresAt.toISOString();
          }

          return {
            success: true,
            message: "Login guru berhasil.",
            user: {
              id: matchingTeacher.id,
              email: matchingTeacher.email,
              username: matchingTeacher.username,
              fullName: matchingTeacher.fullName,
              avatarUrl: matchingTeacher.avatarUrl
                ? `/api/profile/avatar?v=${matchingTeacher.updatedAt.getTime()}`
                : null,
              role: "TEACHER",
              identifierLabel: "NUPTK",
              identifierValue: matchingTeacher.teacher.nuptk ?? "",
              classAccessId,
              classAccessLabel,
              classAccessTokenExpiresAt,
            },
            redirectTo: ROLE_HOME_PATH.TEACHER,
          };
        }
        if (accountType === "TEACHER") {
          return { success: false, message: "Nama guru atau token tidak sesuai." };
        }
      }

      // Login umum tetap menyamarkan pilihan peran: server mencocokkan guru,
      // lalu siswa, kemudian Admin. Password Admin dimasukkan pada kolom NISN.
      if (accountType === "AUTO") {
        const studentResult = await authenticateStudent(exactStudentName, normalizedNisn, password);
        if (studentResult.success) return studentResult;

        const adminUser = await findAdminByIdentifier(normalizedName);
        if (adminUser && await verifyPassword(normalizedNisn, adminUser.passwordHash)) {
          return createAdminAuthResult(adminUser);
        }
        return studentResult;
      }

      if (accountType !== "ADMIN") {
        return { success: false, message: "Nama atau token tidak sesuai." };
      }

      const staffUser = await findAdminByIdentifier(normalizedName);

      if (!staffUser) {
        return {
          success: false,
          message:
            "Akun tidak ditemukan. Jika Anda siswa, pastikan kolom NISN ikut diisi.",
        };
      }

      const valid = await verifyPassword(normalizedNisn, staffUser.passwordHash);
      if (!valid) {
        return {
          success: false,
          message: "Nama atau token tidak sesuai.",
        };
      }

      return createAdminAuthResult(staffUser);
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
  if (accountType === "AUTO") {
    const demoAdmin = DEMO_ACCOUNTS.find(
      (entry) => entry.user.role === "ADMIN" && (
        entry.user.fullName.toLowerCase() === normalizedName ||
        entry.user.email.toLowerCase() === normalizedName ||
        entry.user.username.toLowerCase() === normalizedName
      )
    );
    if (demoAdmin && await verifyPassword(normalizedNisn, demoAdmin.passwordHash)) {
      return { success: true, message: "Login berhasil.", user: demoAdmin.user, redirectTo: ROLE_HOME_PATH.ADMIN };
    }
    return { success: false, message: "Login siswa atau guru membutuhkan database sekolah yang aktif. Hubungi admin." };
  }

  if (accountType === "TEACHER") {
    return {
      success: false,
      message: "Login guru memerlukan database sekolah yang aktif. Hubungi admin.",
    };
  }

  if (accountType === "STUDENT") {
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

async function findAdminByIdentifier(normalizedIdentifier: string) {
  return prisma.user.findFirst({
    where: {
      isActive: true,
      role: "ADMIN",
      OR: [
        { fullName: { equals: normalizedIdentifier, mode: "insensitive" } },
        { email: { equals: normalizedIdentifier, mode: "insensitive" } },
        { username: { equals: normalizedIdentifier, mode: "insensitive" } },
      ],
    },
    include: { admin: true },
  });
}

function createAdminAuthResult(staffUser: NonNullable<Awaited<ReturnType<typeof findAdminByIdentifier>>>): AuthResult {
  const role = staffUser.role as UserRole;
  const sessionUser: SessionUser = {
    id: staffUser.id,
    email: staffUser.email,
    username: staffUser.username,
    fullName: staffUser.fullName,
    avatarUrl: staffUser.avatarUrl
      ? `/api/profile/avatar?v=${staffUser.updatedAt.getTime()}`
      : null,
    role,
    identifierLabel: "Jabatan",
    identifierValue: staffUser.admin?.position || "Admin",
  };
  return {
    success: true,
    message: "Login berhasil.",
    user: sessionUser,
    redirectTo: ROLE_HOME_PATH[role],
  };
}
