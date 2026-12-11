export type ExamLifecycleStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export interface SchoolInfo {
  name: string;
  shortName: string;
  accreditation: string;
  academicYear: string;
  semester: string;
  address: string;
  phone: string;
  email: string;
  tagline: string;
  description: string;
  highlights: Array<{
    title: string;
    description: string;
  }>;
}

export interface TeacherDirectoryItem {
  id: string;
  nip: string;
  fullName: string;
  subjects: string[];
  homeroomClass: string | null;
  status: "Aktif" | "Cuti";
}

export interface SubjectCatalogItem {
  id: string;
  code: string;
  name: string;
  gradeLevel: string;
  category: "Umum" | "Kejuruan" | "Peminatan";
  teacherCount: number;
  description: string;
}

export interface DashboardStatItem {
  id: string;
  label: string;
  value: string;
  helper: string;
  iconName:
    | "users"
    | "graduation-cap"
    | "book-open"
    | "building"
    | "clipboard-list"
    | "check-circle"
    | "clock"
    | "award"
    | "file-text";
}

export interface AdminAcademicRecord {
  id: string;
  className: string;
  major: string;
  homeroomTeacher: string;
  studentCount: number;
  activeExams: number;
  academicYear: string;
}

export interface AdminStudentRow {
  id: string;
  fullName: string;
  nisn: string;
  seatNumber: string;
  isActive: boolean;
  lastSeenAt: string | null;
  grade: "X" | "XI" | "XII";
  majorCode: "RPL" | "AKL";
}

export interface AdminClassStudentGroup {
  id: string;
  grade: "X" | "XI" | "XII";
  majorCode: "RPL" | "AKL";
  className: string;
  major: string;
  activeToken: string | null;
  tokenExpiresAt: string | null;
  students: AdminStudentRow[];
}

export interface TeacherExamSummary {
  id: string;
  title: string;
  subjectName: string;
  className: string;
  questionCount: number;
  durationMinutes: number;
  scheduleLabel: string;
  endAt?: string;
  startAt?: string;
  status: ExamLifecycleStatus;
}

export interface AdminExamListItem {
  id: string;
  title: string;
  subjectName: string;
  className: string;
  scheduleLabel: string;
  durationMinutes: number;
  questionCount: number;
  attemptCount: number;
  status: ExamLifecycleStatus;
  startAt: string;
  endAt?: string;
}

export interface AdminExamListData {
  items: AdminExamListItem[];
  editableExams: Array<Pick<AdminExamListItem, "id" | "title" | "subjectName" | "className" | "status">>;
  totalCount: number;
  page: number;
  pageCount: number;
  source: "supabase" | "demo" | "error";
}

export interface StudentExamScheduleItem {
  id: string;
  title: string;
  subjectName: string;
  teacherName: string;
  durationMinutes: number;
  scheduleLabel: string;
  state: "Tersedia" | "Terjadwal" | "Terlewat" | "Selesai";
  publishedScore: number | null;
}

