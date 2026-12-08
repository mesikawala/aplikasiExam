import { Suspense } from "react";
import { redirect } from "next/navigation";
import { StudentExamRoom } from "@/components/dashboard/student-exam-room";
import { getCurrentSession } from "@/lib/auth/session";

interface StudentExamRoomPageProps {
  params: Promise<{ examId: string }>;
}

export const metadata = {
  title: "Ruang Ujian",
};

async function StudentExamRoomContent({ params }: StudentExamRoomPageProps) {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "STUDENT") redirect("/unauthorized");

  const { examId } = await params;
  return <StudentExamRoom examId={examId} />;
}

function RoomFallback() {
  return (
    <div className="mx-auto flex min-h-72 max-w-5xl items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-sm text-slate-600">
      Menyiapkan ruang ujian…
    </div>
  );
}

export default function StudentExamRoomPage({ params }: StudentExamRoomPageProps) {
  return (
    <Suspense fallback={<RoomFallback />}>
      <StudentExamRoomContent params={params} />
    </Suspense>
  );
}
