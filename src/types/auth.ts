export type UserRole = "ADMIN" | "TEACHER" | "STUDENT";

export interface SessionUser {
  id: string;
  email: string;
  username: string;
  fullName: string;
  avatarUrl?: string | null;
  role: UserRole;
  identifierLabel: string; // NIP / NIS / Jabatan
  identifierValue: string;
  classLabel?: string; // Khusus siswa, misal "XII RPL 1"
  classAccessId?: string; // Kelas yang tokennya dimasukkan guru saat login
  classAccessLabel?: string;
  classAccessTokenExpiresAt?: string; // Versi token untuk mencabut akses saat token kelas direset
}

export interface AuthResult {
  success: boolean;
  message: string;
  user?: SessionUser;
  redirectTo?: string;
}

