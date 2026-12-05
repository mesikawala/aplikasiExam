import type {
  AdminAcademicRecord,
  DashboardStatItem,
  SchoolInfo,
  StudentExamScheduleItem,
  SubjectCatalogItem,
  TeacherDirectoryItem,
  TeacherExamSummary,
} from "@/types/academic";
import type { SessionUser } from "@/types/auth";

export const SCHOOL_INFO: SchoolInfo = {
  name: "SMK Negeri 1 Nusantara",
  shortName: "SMKN 1 Nusantara",
  accreditation: "Terakreditasi A",
  academicYear: "2026/2027",
  semester: "Semester Ganjil",
  address: "Jl. Pendidikan No. 45, Kota Nusantara",
  phone: "(021) 555-0194",
  email: "akademik@smkn1nusantara.sch.id",
  tagline: "Platform Sistem Informasi Akademik & Ujian Berbasis Komputer (CBT)",
  description:
    "EduTest membantu sekolah menyelenggarakan evaluasi harian dan ujian semester secara terstruktur, transparan, dan siap diakses melalui perangkat desktop maupun seluler.",
  highlights: [
    {
      title: "Manajemen Akademik Terpadu",
      description:
        "Pengelolaan data siswa, guru, kelas, jurusan, mata pelajaran, serta tahun ajaran dalam satu basis data.",
    },
    {
      title: "Ujian CBT Aman & Terukur",
      description:
        "Mendukung ujian harian dan semester dengan soal pilihan ganda, essay, pengatur waktu, dan penilaian otomatis.",
    },
    {
      title: "Siap Progressive Web App (PWA)",
      description:
        "Dirancang responsif dan ringan sehingga nantinya dapat dipasang langsung di perangkat siswa maupun guru.",
    },
  ],
};

export const PUBLIC_TEACHERS: TeacherDirectoryItem[] = [
  {
    id: "tch-1",
    nip: "19840512 201001 1 014",
    fullName: "Budi Santoso, S.Pd., M.Kom.",
    subjects: ["Pemrograman Web", "Basis Data"],
    homeroomClass: "XII RPL 1",
    status: "Aktif",
  },
  {
    id: "tch-2",
    nip: "19870921 201212 2 008",
    fullName: "Siti Rahmawati, S.Pd., M.Pd.",
    subjects: ["Matematika Terapan", "Statistika"],
    homeroomClass: "XI RPL 2",
    status: "Aktif",
  },
  {
    id: "tch-3",
    nip: "19900315 201503 1 003",
    fullName: "Ahmad Fauzi, S.T.",
    subjects: ["Administrasi Sistem Jaringan", "Keamanan Jaringan"],
    homeroomClass: "XII TKJ 1",
    status: "Aktif",
  },
  {
    id: "tch-4",
    nip: "19861108 201402 2 005",
    fullName: "Dewi Lestari, S.S., M.Hum.",
    subjects: ["Bahasa Indonesia", "Bahasa Inggris"],
    homeroomClass: "X AKL 1",
    status: "Aktif",
  },
  {
    id: "tch-5",
    nip: "19910719 201801 1 011",
    fullName: "Rizky Pratama, S.Kom.",
    subjects: ["Pemrograman Berorientasi Objek", "Desain Antarmuka"],
    homeroomClass: "XI RPL 1",
    status: "Aktif",
  },
  {
    id: "tch-6",
    nip: "19830227 200903 2 002",
    fullName: "Ratna Sari, S.E., M.Ak.",
    subjects: ["Akuntansi Keuangan", "Komputer Akuntansi"],
    homeroomClass: "XII AKL 1",
    status: "Aktif",
  },
];

export const PUBLIC_SUBJECTS: SubjectCatalogItem[] = [
  {
    id: "sub-1",
    code: "RPL-301",
    name: "Pemrograman Web",
    gradeLevel: "Kelas XI & XII",
    category: "Kejuruan",
    teacherCount: 2,
    description:
      "Pengembangan aplikasi web modern menggunakan HTML, CSS, TypeScript, dan integrasi basis data.",
  },
  {
    id: "sub-2",
    code: "RPL-302",
    name: "Basis Data",
    gradeLevel: "Kelas XI & XII",
    category: "Kejuruan",
    teacherCount: 2,
    description:
      "Perancangan skema relasional, normalisasi, dan kueri SQL pada sistem manajemen basis data PostgreSQL.",
  },
  {
    id: "sub-3",
    code: "TKJ-301",
    name: "Administrasi Sistem Jaringan",
    gradeLevel: "Kelas XI & XII",
    category: "Kejuruan",
    teacherCount: 2,
    description:
      "Konfigurasi server Linux, layanan DNS, DHCP, routing, dan pemantauan infrastruktur jaringan.",
  },
  {
    id: "sub-4",
    code: "UMM-101",
    name: "Matematika Terapan",
    gradeLevel: "Kelas X, XI & XII",
    category: "Umum",
    teacherCount: 3,
    description:
      "Logika matematika, aljabar matriks, trigonometri, dan statistika untuk pemecahan masalah teknik.",
  },
  {
    id: "sub-5",
    code: "UMM-102",
    name: "Bahasa Inggris",
    gradeLevel: "Kelas X, XI & XII",
    category: "Umum",
    teacherCount: 2,
    description:
      "Komunikasi profesional, pemahaman teks teknis, dan literasi akademik tingkat menengah kejuruan.",
  },
  {
    id: "sub-6",
    code: "AKL-201",
    name: "Akuntansi Keuangan",
    gradeLevel: "Kelas XI & XII",
    category: "Kejuruan",
    teacherCount: 2,
    description:
      "Siklus pencatatan transaksi keuangan perusahaan jasa, dagang, serta penyusunan laporan keuangan.",
  },
];

export interface DemoAccountRecord {
  user: SessionUser;
  /** bcrypt hash for "EduTest123!" */
  passwordHash: string;
  demoPasswordHint: string;
}

/**
 * Password untuk seluruh akun demo Tahap 1: "EduTest123!"
 * Hash dibuat dengan bcryptjs (cost 10) agar proses verifikasi tetap nyata.
 */
export const DEMO_ACCOUNTS: DemoAccountRecord[] = [
  {
    user: {
      id: "demo-admin-1",
      email: "admin@edutest.sch.id",
      username: "admin",
      fullName: "Hendra Wijaya, S.Kom.",
      role: "ADMIN",
      identifierLabel: "Jabatan",
      identifierValue: "Kepala Tata Usaha & Admin CBT",
    },
    passwordHash:
      "$2b$10$kflKW422p6qvWPslxpXenuWSyt/u9LNFQje3e16aZyTCDnoqaGIwu",
    demoPasswordHint: "EduTest123!",
  },
  {
    user: {
      id: "demo-teacher-1",
      email: "guru@edutest.sch.id",
      username: "guru",
      fullName: "Budi Santoso, S.Pd., M.Kom.",
      role: "TEACHER",
      identifierLabel: "NIP",
      identifierValue: "19840512 201001 1 014",
    },
    passwordHash:
      "$2b$10$kflKW422p6qvWPslxpXenuWSyt/u9LNFQje3e16aZyTCDnoqaGIwu",
    demoPasswordHint: "EduTest123!",
  },
  {
    user: {
      id: "demo-student-1",
      email: "siswa@edutest.sch.id",
      username: "siswa",
      fullName: "Nadia Putri Maharani",
      role: "STUDENT",
      identifierLabel: "NIS",
      identifierValue: "202410042",
      classLabel: "XII RPL 1",
    },
    passwordHash:
      "$2b$10$kflKW422p6qvWPslxpXenuWSyt/u9LNFQje3e16aZyTCDnoqaGIwu",
    demoPasswordHint: "EduTest123!",
  },
];

export const ADMIN_STATS: DashboardStatItem[] = [
  {
    id: "total-students",
    label: "Total Siswa Aktif",
    value: "864",
    helper: "Tersebar di 24 rombongan belajar",
    iconName: "users",
  },
  {
    id: "total-teachers",
    label: "Total Guru Pengampu",
    value: "48",
    helper: "Semua akun terverifikasi",
    iconName: "graduation-cap",
  },
  {
    id: "total-classes",
    label: "Kelas & Jurusan",
    value: "24 / 4",
    helper: "RPL, TKJ, AKL, dan DKV",
    iconName: "building",
  },
  {
    id: "total-exams",
    label: "Ujian Terjadwal",
    value: "18",
    helper: "Semester Ganjil 2026/2027",
    iconName: "clipboard-list",
  },
];

export const ADMIN_ACADEMIC_RECORDS: AdminAcademicRecord[] = [
  {
    id: "cls-1",
    className: "XII RPL 1",
    major: "Rekayasa Perangkat Lunak",
    homeroomTeacher: "Budi Santoso, S.Pd., M.Kom.",
    studentCount: 36,
    activeExams: 3,
    academicYear: "2026/2027",
  },
  {
    id: "cls-2",
    className: "XII RPL 2",
    major: "Rekayasa Perangkat Lunak",
    homeroomTeacher: "Rizky Pratama, S.Kom.",
    studentCount: 35,
    activeExams: 3,
    academicYear: "2026/2027",
  },
  {
    id: "cls-3",
    className: "XII TKJ 1",
    major: "Teknik Komputer & Jaringan",
    homeroomTeacher: "Ahmad Fauzi, S.T.",
    studentCount: 36,
    activeExams: 2,
    academicYear: "2026/2027",
  },
  {
    id: "cls-4",
    className: "XI RPL 1",
    major: "Rekayasa Perangkat Lunak",
    homeroomTeacher: "Rizky Pratama, S.Kom.",
    studentCount: 36,
    activeExams: 2,
    academicYear: "2026/2027",
  },
  {
    id: "cls-5",
    className: "XI RPL 2",
    major: "Rekayasa Perangkat Lunak",
    homeroomTeacher: "Siti Rahmawati, S.Pd., M.Pd.",
    studentCount: 34,
    activeExams: 2,
    academicYear: "2026/2027",
  },
  {
    id: "cls-6",
    className: "XII AKL 1",
    major: "Akuntansi & Keuangan Lembaga",
    homeroomTeacher: "Ratna Sari, S.E., M.Ak.",
    studentCount: 36,
    activeExams: 3,
    academicYear: "2026/2027",
  },
];

export const TEACHER_STATS: DashboardStatItem[] = [
  {
    id: "teacher-subjects",
    label: "Mata Pelajaran Diampu",
    value: "2",
    helper: "Pemrograman Web & Basis Data",
    iconName: "book-open",
  },
  {
    id: "teacher-questions",
    label: "Koleksi Soal Tersimpan",
    value: "125",
    helper: "95 Pilihan Ganda · 30 Essay",
    iconName: "file-text",
  },
  {
    id: "teacher-active-exams",
    label: "Ujian Terpublikasi",
    value: "4",
    helper: "Untuk kelas XI & XII RPL",
    iconName: "clipboard-list",
  },
  {
    id: "teacher-pending-review",
    label: "Menunggu Koreksi Essay",
    value: "14",
    helper: "Lembar jawaban siswa terbaru",
    iconName: "check-circle",
  },
];

export const TEACHER_EXAMS: TeacherExamSummary[] = [
  {
    id: "exm-1",
    title: "Ujian Harian 1: REST API & Next.js",
    subjectName: "Pemrograman Web",
    className: "XII RPL 1",
    type: "DAILY",
    questionCount: 25,
    durationMinutes: 60,
    scheduleLabel: "Senin, 7 Des 2026 · 08:00 WIB",
    status: "PUBLISHED",
  },
  {
    id: "exm-2",
    title: "Penilaian Akhir Semester: Normalisasi & SQL",
    subjectName: "Basis Data",
    className: "XII RPL 1",
    type: "SEMESTER",
    questionCount: 40,
    durationMinutes: 90,
    scheduleLabel: "Rabu, 9 Des 2026 · 09:30 WIB",
    status: "PUBLISHED",
  },
  {
    id: "exm-3",
    title: "Ujian Harian 2: Relasi Tabel PostgreSQL",
    subjectName: "Basis Data",
    className: "XI RPL 1",
    type: "DAILY",
    questionCount: 20,
    durationMinutes: 45,
    scheduleLabel: "Jumat, 11 Des 2026 · 10:00 WIB",
    status: "DRAFT",
  },
  {
    id: "exm-4",
    title: "Penilaian Akhir Semester: Pemrograman Web",
    subjectName: "Pemrograman Web",
    className: "XII RPL 2",
    type: "SEMESTER",
    questionCount: 40,
    durationMinutes: 90,
    scheduleLabel: "Kamis, 10 Des 2026 · 08:00 WIB",
    status: "PUBLISHED",
  },
];

export const STUDENT_STATS: DashboardStatItem[] = [
  {
    id: "student-upcoming",
    label: "Ujian Mendatang",
    value: "2",
    helper: "Jadwal minggu ini",
    iconName: "clock",
  },
  {
    id: "student-completed",
    label: "Ujian Selesai",
    value: "6",
    helper: "Semester Ganjil 2026/2027",
    iconName: "check-circle",
  },
  {
    id: "student-subjects",
    label: "Mata Pelajaran Aktif",
    value: "8",
    helper: "Kelas XII RPL 1",
    iconName: "book-open",
  },
  {
    id: "student-average",
    label: "Rata-rata Nilai",
    value: "87,5",
    helper: "Dari hasil yang dipublikasikan",
    iconName: "award",
  },
];

export const STUDENT_EXAMS: StudentExamScheduleItem[] = [
  {
    id: "st-exm-1",
    title: "Ujian Harian 1: REST API & Next.js",
    subjectName: "Pemrograman Web",
    teacherName: "Budi Santoso, S.Pd., M.Kom.",
    type: "DAILY",
    durationMinutes: 60,
    scheduleLabel: "Senin, 7 Des 2026 · 08:00 WIB",
    state: "Tersedia",
    publishedScore: null,
  },
  {
    id: "st-exm-2",
    title: "Penilaian Akhir Semester: Normalisasi & SQL",
    subjectName: "Basis Data",
    teacherName: "Budi Santoso, S.Pd., M.Kom.",
    type: "SEMESTER",
    durationMinutes: 90,
    scheduleLabel: "Rabu, 9 Des 2026 · 09:30 WIB",
    state: "Terjadwal",
    publishedScore: null,
  },
  {
    id: "st-exm-3",
    title: "Ujian Harian 1: Statistika & Peluang",
    subjectName: "Matematika Terapan",
    teacherName: "Siti Rahmawati, S.Pd., M.Pd.",
    type: "DAILY",
    durationMinutes: 60,
    scheduleLabel: "Selasa, 24 Nov 2026 · Selesai",
    state: "Selesai",
    publishedScore: 90,
  },
  {
    id: "st-exm-4",
    title: "Ujian Harian 2: Technical Reading",
    subjectName: "Bahasa Inggris",
    teacherName: "Dewi Lestari, S.S., M.Hum.",
    type: "DAILY",
    durationMinutes: 45,
    scheduleLabel: "Kamis, 19 Nov 2026 · Selesai",
    state: "Selesai",
    publishedScore: 85,
  },
];
