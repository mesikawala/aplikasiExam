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
  | "graduation-cap"
  | "shield-alert"
  | "user-round";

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
      label: "Jadwal Ujian",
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
      label: "Guru",
      href: "/admin/guru",
      icon: "user-check",
      status: "active",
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
      label: "Kelola Ujian",
      href: "/admin/ujian",
      icon: "clipboard-list",
      status: "active",
    },
    {
      id: "admin-violations",
      label: "Pelanggaran",
      href: "/admin/pelanggaran",
      icon: "shield-alert",
      status: "active",
    },
    {
      id: "admin-exam-results",
      label: "Hasil Ujian",
      href: "/admin/hasil-ujian",
      icon: "award",
      status: "active",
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
      id: "teacher-questions",
      label: "Bank Soal",
      href: "#tahap-3-bank-soal",
      icon: "file-question",
      status: "upcoming",
      phaseNote: "Modul pembuatan soal pilihan ganda dan essay dijadwalkan pada Tahap 3.",
    },
    {
      id: "teacher-exams",
      label: "Kelola Ujian",
      href: "/guru/ujian",
      icon: "clipboard-list",
      status: "active",
    },
    {
      id: "teacher-results",
      label: "Hasil Ujian Siswa",
      href: "/guru/hasil-ujian",
      icon: "award",
      status: "active",
    },
    {
      id: "teacher-violations",
      label: "Pelanggaran",
      href: "/guru/pelanggaran",
      icon: "shield-alert",
      status: "active",
    },
    {
      id: "teacher-profile",
      label: "Tentang Saya",
      href: "/guru/tentang-saya",
      icon: "user-round",
      status: "active",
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
      id: "student-profile",
      label: "Profil Saya",
      href: "/siswa/profil",
      icon: "user-round",
      status: "active",
    },
    {
      id: "student-schedule",
      label: "Jadwal Ujian",
      href: "/siswa/jadwal",
      icon: "calendar-range",
      status: "active",
    },
    {
      id: "student-cbt",
      label: "Ujian Online",
      href: "/siswa/ujian",
      icon: "play-circle",
      status: "active",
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
      href: "/siswa/hasil-ujian",
      icon: "award",
      status: "active",
    },
  ],
};

