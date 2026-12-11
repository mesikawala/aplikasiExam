import { NextResponse } from "next/server";
import { getCurrentSession, getSessionCookieOptions, isHttpsRequest, signSessionToken } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

const MAX_AVATAR_LENGTH = 340_000;
const JPEG_DATA_URL = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/;

function parseStoredJpeg(value: string | null) {
  if (!value) return null;
  const match = JPEG_DATA_URL.exec(value);
  if (!match || value.length > MAX_AVATAR_LENGTH) return null;
  const bytes = Buffer.from(match[1], "base64");
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return null;
  return bytes;
}

function privateJson(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, private" },
  });
}

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return new Response(null, { status: 401, headers: { "Cache-Control": "no-store, private" } });
  if (!isDatabaseConfigured()) return new Response(null, { status: 503, headers: { "Cache-Control": "no-store, private" } });

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.id, role: session.role, isActive: true },
      select: { avatarUrl: true },
    });
    const bytes = parseStoredJpeg(user?.avatarUrl ?? null);
    if (!bytes) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store, private" } });
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Length": String(bytes.length),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[ProfileAvatarGET] Gagal mengambil foto profil:", error);
    return new Response(null, { status: 500, headers: { "Cache-Control": "no-store, private" } });
  }
}

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) return privateJson({ success: false, message: "Sesi login tidak ditemukan." }, 401);
  if (!isDatabaseConfigured()) return privateJson({ success: false, message: "Database belum dikonfigurasi." }, 503);
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return privateJson({ success: false, message: "Format permintaan tidak valid." }, 415);
  }
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_AVATAR_LENGTH + 128) {
    return privateJson({ success: false, message: "Ukuran foto profil melebihi batas." }, 413);
  }

  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || !("avatarUrl" in body)) {
      return privateJson({ success: false, message: "Data foto profil tidak valid." }, 400);
    }

    const avatarUrl = body.avatarUrl;
    if (avatarUrl !== null && (typeof avatarUrl !== "string" || avatarUrl.length > MAX_AVATAR_LENGTH)) {
      return privateJson({ success: false, message: "Ukuran foto profil melebihi batas." }, 413);
    }

    if (typeof avatarUrl === "string") {
      const match = JPEG_DATA_URL.exec(avatarUrl);
      if (!match) return privateJson({ success: false, message: "Foto harus berupa gambar JPEG yang valid." }, 400);
      if (!parseStoredJpeg(avatarUrl)) {
        return privateJson({ success: false, message: "Isi file bukan foto JPEG yang valid." }, 400);
      }
    }

    const updated = await prisma.user.updateMany({
      where: { id: session.id, role: session.role, isActive: true },
      data: { avatarUrl },
    });
    if (updated.count !== 1) {
      return privateJson({ success: false, message: "Akun aktif tidak ditemukan." }, 404);
    }

    const nextAvatarUrl = avatarUrl ? `/api/profile/avatar?v=${Date.now()}` : null;
    const nextSession = { ...session, avatarUrl: nextAvatarUrl };
    const token = await signSessionToken(nextSession);
    const cookieOptions = getSessionCookieOptions(isHttpsRequest(request), session.role);
    const response = privateJson({ success: true, avatarUrl: nextAvatarUrl });
    response.cookies.set(cookieOptions.name, token, {
      httpOnly: cookieOptions.httpOnly,
      sameSite: cookieOptions.sameSite,
      secure: cookieOptions.secure,
      path: cookieOptions.path,
      maxAge: cookieOptions.maxAge,
    });
    return response;
  } catch (error) {
    console.error("[ProfileAvatarPATCH] Gagal menyimpan foto profil:", error);
    return privateJson({ success: false, message: "Foto profil gagal disimpan. Coba lagi." }, 500);
  }
}
