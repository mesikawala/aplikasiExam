import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

function privateJson(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, private" },
  });
}

export async function POST() {
  const session = await getCurrentSession();
  if (!session || session.role !== "STUDENT") {
    return privateJson({ success: false }, 401);
  }
  if (!isDatabaseConfigured()) {
    return privateJson({ success: false }, 503);
  }

  try {
    await prisma.student.updateMany({
      where: { userId: session.id },
      data: { lastSeenAt: new Date() },
    });
    return privateJson({ success: true });
  } catch (error) {
    console.error("[StudentPresence] Gagal memperbarui status online:", error);
    return privateJson({ success: false }, 500);
  }
}
