export interface ExamResultsExam {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
  className: string;
  gradeLevel: number | null;
  startAt: string;
  questionCount: number;
  resultsExportedAt: string | null;
  canDeleteResults: boolean;
}

export interface ExamReviewQuestion {
  id: string;
  prompt: string;
  type: string;
  points: number;
  options: Array<{ id: string; label: string; content: string; isCorrect: boolean }>;
}

export interface ExamReviewAnswer {
  id: string;
  questionId: string;
  selectedOptionId: string | null;
  isCorrect: boolean | null;
  pointsEarned: number | null;
  gradedByTeacher: boolean;
}

export interface ExamAttemptReviewData {
  questions: ExamReviewQuestion[];
  answers: ExamReviewAnswer[];
}

export interface ExamResultsSubject {
  id: string;
  name: string;
}

export interface ExamResultsExamListItem {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
  className: string;
  gradeLevel: number | null;
  startAt: string;
  questionCount: number;
  resultsExportedAt: string | null;
  canDeleteResults: boolean;
}

export interface ExamResultAttempt {
  id: string;
  status: "SUBMITTED" | "GRADED";
  submittedAt: string | null;
  student: { name: string; nisn: string | null; seatNumber: string | null; className: string };
  result: {
    totalScore: number;
    maxScore: number;
    percentage: number;
    isPassed: boolean;
    isPublished: boolean;
  } | null;
}

export interface ExamResultsDashboardData {
  source: "supabase" | "error";
  subjects: ExamResultsSubject[];
  selectedSubjectId: string | null;
  exams: ExamResultsExamListItem[];
  examListPage: number;
  examListPageCount: number;
  examListTotalCount: number;
  selectedExam: ExamResultsExam | null;
  attempts: ExamResultAttempt[];
  page: number;
  pageCount: number;
  totalCount: number;
  publishedCount: number;
}

export interface StudentPublishedResult {
  id: string;
  examinationId: string;
  title: string;
  subjectName: string;
  className: string;
  submittedAt: string | null;
  totalScore: number;
  maxScore: number;
  percentage: number;
  isPassed: boolean;
}

export interface StudentResultsPageData {
  source: "supabase" | "error";
  items: StudentPublishedResult[];
  page: number;
  pageCount: number;
  totalCount: number;
  highlightExamId: string | null;
  highlightFound: boolean;
}
