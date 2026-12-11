import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

function privateJson(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, private" },
  });
}

export async function GET() {
  const session = await getCurrentSession();
  if (!session || session.role !== "ADMIN") {
    return privateJson({ success: false, message: "Akses ditolak." }, 403);
  }
  if (!isDatabaseConfigured()) {
    return privateJson({ success: false, message: "Database belum dikonfigurasi." }, 503);
  }

  try {
    const students = await prisma.student.findMany({
      select: {
        id: true,
        lastSeenAt: true,
        user: { select: { isActive: true } },
      },
    });
    return privateJson({
      success: true,
      students: students.map((student) => ({
        id: student.id,
        isActive: student.user.isActive,
        lastSeenAt: student.lastSeenAt?.toISOString() ?? null,
      })),
    });
  } catch (error) {
    console.error("[AdminStudentPresence] Gagal memuat status online:", error);
    return privateJson({ success: false, message: "Status siswa belum dapat dimuat." }, 500);
  }
}
