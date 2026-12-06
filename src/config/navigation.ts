import type { UserRole } from "@/types/auth";

export type NavIconName =
  | "layout-dashboard"
  | "users"
  | "user-check"
  | "book-open"
  | "building-2"
  | "calendar-range"
  | "clipboard-list"
  | "file-question"
  | "file-up"
  | "play-circle"
  | "award"
  | "graduation-cap";

export interface SidebarNavItem {
  id: string;
  label: string;
  href: string;
  icon: NavIconName;
  status: "active" | "upcoming";
  phaseNote?: string;
}

export const ROLE_HOME_PATH: Record<UserRole, string> = {
  ADMIN: "/admin",
  TEACHER: "/guru",
  STUDENT: "/siswa",
};

export const ROLE_LABEL: Record<UserRole, string> = {
  ADMIN: "Administrator",
  TEACHER: "Guru",
  STUDENT: "Siswa",
};

export const SIDEBAR_NAV_BY_ROLE: Record<UserRole, SidebarNavItem[]> = {
  ADMIN: [
    {
      id: "admin-overview",
      label: "Dashboard Admin",
      href: "/admin",
      icon: "layout-dashboard",
      status: "active",
    },
    {
      id: "admin-student-table",
      label: "Tabel Siswa",
      href: "/admin/siswa",
      icon: "users",
      status: "active",
    },
    {
      id: "admin-schedule",
      label: "Jadwal",
      href: "/admin/jadwal",
      icon: "calendar-range",
      status: "active",
    },
    {
      id: "admin-students",
      label: "Data Siswa",
      href: "#tahap-2-siswa",
      icon: "users",
      status: "upcoming",
      phaseNote: "Modul CRUD data siswa dan impor kelas dijadwalkan pada Tahap 2.",
    },
    {
      id: "admin-teachers",
      label: "Data Guru",
      href: "#tahap-2-guru",
      icon: "user-check",
      status: "upcoming",
      phaseNote: "Modul manajemen data guru dan penugasan mapel dijadwalkan pada Tahap 2.",
    },
    {
      id: "admin-subjects",
      label: "Mata Pelajaran",
      href: "#tahap-2-mapel",
      icon: "book-open",
      status: "upcoming",
      phaseNote: "Modul kurikulum dan mata pelajaran dijadwalkan pada Tahap 2.",
    },
    {
      id: "admin-classes",
      label: "Kelas & Jurusan",
      href: "#tahap-2-kelas",
      icon: "building-2",
      status: "upcoming",
      phaseNote: "Modul pengelolaan kelas, jurusan, dan wali kelas dijadwalkan pada Tahap 2.",
    },
    {
      id: "admin-academic-year",
      label: "Tahun Ajaran",
      href: "#tahap-2-tahun-ajaran",
      icon: "calendar-range",
      status: "upcoming",
      phaseNote: "Modul tahun ajaran dan semester aktif dijadwalkan pada Tahap 2.",
    },
    {
      id: "admin-exams",
      label: "Data Ujian",
      href: "#tahap-3-ujian",
      icon: "clipboard-list",
      status: "upcoming",
      phaseNote: "Modul pengawasan jadwal dan status ujian sekolah dijadwalkan pada Tahap 3.",
    },
  ],
  TEACHER: [
    {
      id: "teacher-overview",
      label: "Dashboard Guru",
      href: "/guru",
      icon: "layout-dashboard",
      status: "active",
    },
    {
      id: "teacher-subjects",
      label: "Mapel Saya",
      href: "#tahap-2-mapel-guru",
      icon: "book-open",
      status: "upcoming",
      phaseNote: "Halaman detail silabus dan kelas ampu dijadwalkan pada Tahap 2.",
    },
    {
      id: "teacher-questions",
      label: "Bank Soal",
      href: "#tahap-3-bank-soal",
      icon: "file-question",
      status: "upcoming",
      phaseNote: "Modul pembuatan soal pilihan ganda dan essay dijadwalkan pada Tahap 3.",
    },
    {
      id: "teacher-import",
      label: "Import Soal (DOCX/PDF)",
      href: "#tahap-4-import",
      icon: "file-up",
      status: "upcoming",
      phaseNote: "Unggah dokumen DOCX/PDF, parsing AI, dan halaman preview soal dijadwalkan pada Tahap 4.",
    },
    {
      id: "teacher-exams",
      label: "Kelola Ujian",
      href: "#tahap-3-kelola-ujian",
      icon: "clipboard-list",
      status: "upcoming",
      phaseNote: "Modul pembuatan ujian harian & semester dijadwalkan pada Tahap 3.",
    },
    {
      id: "teacher-results",
      label: "Hasil Ujian Siswa",
      href: "#tahap-3-hasil-guru",
      icon: "award",
      status: "upcoming",
      phaseNote: "Modul rekap nilai, koreksi essay, dan publikasi hasil dijadwalkan pada Tahap 3.",
    },
  ],
  STUDENT: [
    {
      id: "student-overview",
      label: "Dashboard Siswa",
      href: "/siswa",
      icon: "layout-dashboard",
      status: "active",
    },
    {
      id: "student-schedule",
      label: "Jadwal Ujian",
      href: "#tahap-3-jadwal",
      icon: "calendar-range",
      status: "upcoming",
      phaseNote: "Halaman kalender jadwal ujian lengkap dijadwalkan pada Tahap 3.",
    },
    {
      id: "student-cbt",
      label: "Ujian Online (CBT)",
      href: "#tahap-3-cbt",
      icon: "play-circle",
      status: "upcoming",
      phaseNote: "Ruang pengerjaan ujian CBT dengan timer & auto-save dijadwalkan pada Tahap 3.",
    },
    {
      id: "student-subjects",
      label: "Mapel & Guru",
      href: "#tahap-2-mapel-siswa",
      icon: "graduation-cap",
      status: "upcoming",
      phaseNote: "Daftar lengkap mata pelajaran dan guru pengampu dijadwalkan pada Tahap 2.",
    },
    {
      id: "student-results",
      label: "Hasil Ujian",
      href: "#tahap-3-nilai",
      icon: "award",
      status: "upcoming",
      phaseNote: "Riwayat nilai ujian yang telah dipublikasikan guru dijadwalkan pada Tahap 3.",
    },
  ],
};

