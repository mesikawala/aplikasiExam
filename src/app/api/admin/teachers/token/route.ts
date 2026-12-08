import { NextResponse } from "next/server";
import { generateReadableToken } from "@/lib/auth/crypto";
import { getCurrentSession } from "@/lib/auth/session";

export async function POST() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { success: false, message: "Sesi login tidak ditemukan." },
      { status: 401 }
    );
  }
  if (session.role !== "ADMIN") {
    return NextResponse.json(
      { success: false, message: "Hanya Admin yang dapat membuat token guru." },
      { status: 403 }
    );
  }

  return NextResponse.json(
    { success: true, token: generateReadableToken(10) },
    { headers: { "Cache-Control": "no-store, private" } }
  );
}
