import { createHash } from "node:crypto";
import { importPKCS8, SignJWT, jwtVerify } from "jose";
import { getAuthSecretString } from "@/lib/auth/crypto";

const GOOGLE_OAUTH_AUDIENCE = "https://oauth2.googleapis.com/token";
const GOOGLE_PLAY_INTEGRITY_SCOPE = "https://www.googleapis.com/auth/playintegrity";
const EXPECTED_PACKAGE_NAME = "id.edutest.student";
const MAX_TOKEN_AGE_MS = 2 * 60 * 1000;

let cachedGoogleAccessToken: { value: string; expiresAt: number } | null = null;

type PlayIntegrityPayload = {
  requestDetails?: {
    requestPackageName?: string;
    requestHash?: string;
    timestampMillis?: string;
  };
  appIntegrity?: { packageName?: string };
  deviceIntegrity?: { deviceRecognitionVerdict?: string[] };
};

export type ExamProofClaims = {
  userId: string;
  examId: string;
};

export const EXAM_PROOF_COOKIE_NAME = "edutest_exam_proof";

export function isAndroidExamIntegrityRequired(): boolean {
  return process.env.EDUTEST_REQUIRE_ANDROID_EXAM_APP?.trim().toLowerCase() === "true";
}

export function getExamRequestHash(method: string, pathname: string, body: string): string {
  return createHash("sha256")
    .update(`${method.toUpperCase()}\n${pathname}\n${body}`, "utf8")
    .digest("base64url");
}

export async function getRequestIntegrityHash(request: Request): Promise<string> {
  const body = await request.clone().text();
  const url = new URL(request.url);
  return getExamRequestHash(request.method, `${url.pathname}${url.search}`, body);
}

async function getGoogleAccessToken(): Promise<string> {
  if (cachedGoogleAccessToken && cachedGoogleAccessToken.expiresAt > Date.now() + 60_000) {
    return cachedGoogleAccessToken.value;
  }

  const serviceAccountEmail = process.env.PLAY_INTEGRITY_SERVICE_ACCOUNT_EMAIL?.trim();
  const privateKey = process.env.PLAY_INTEGRITY_SERVICE_ACCOUNT_PRIVATE_KEY
    ?.replace(/\\n/g, "\n")
    .trim();
  if (!serviceAccountEmail || !privateKey) {
    throw new Error("Play Integrity service account belum dikonfigurasi.");
  }

  const now = Math.floor(Date.now() / 1000);
  const assertion = await new SignJWT({ scope: GOOGLE_PLAY_INTEGRITY_SCOPE })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(serviceAccountEmail)
    .setAudience(GOOGLE_OAUTH_AUDIENCE)
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(await importPKCS8(privateKey, "RS256"));

  const tokenResponse = await fetch(GOOGLE_OAUTH_AUDIENCE, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    cache: "no-store",
  });
  if (!tokenResponse.ok) throw new Error("Google OAuth menolak kredensial Play Integrity.");

  const tokenBody = await tokenResponse.json() as { access_token?: string; expires_in?: number };
  if (!tokenBody.access_token) throw new Error("Google OAuth tidak mengembalikan access token.");
  cachedGoogleAccessToken = {
    value: tokenBody.access_token,
    expiresAt: Date.now() + Math.max(60, tokenBody.expires_in ?? 3600) * 1000,
  };
  return tokenBody.access_token;
}

export async function verifyPlayIntegrityToken(
  integrityToken: string,
  expectedRequestHash: string,
): Promise<boolean> {
  const projectNumber = process.env.PLAY_INTEGRITY_CLOUD_PROJECT_NUMBER?.trim();
  if (!projectNumber || !/^\d+$/.test(projectNumber) || !integrityToken || integrityToken.length > 20_000) {
    return false;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const response = await fetch(
      `https://playintegrity.googleapis.com/v1/${EXPECTED_PACKAGE_NAME}:decodeIntegrityToken`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ integrity_token: integrityToken }),
        cache: "no-store",
      },
    );
    if (!response.ok) return false;

    const decoded = await response.json() as { tokenPayloadExternal?: PlayIntegrityPayload };
    const payload = decoded.tokenPayloadExternal;
    const requestDetails = payload?.requestDetails;
    const timestamp = Number(requestDetails?.timestampMillis);
    const age = Date.now() - timestamp;

    return Boolean(
      requestDetails?.requestPackageName === EXPECTED_PACKAGE_NAME &&
      requestDetails.requestHash === expectedRequestHash &&
      Number.isFinite(timestamp) &&
      age >= -30_000 &&
      age <= MAX_TOKEN_AGE_MS &&
      // APK sekolah dipasang langsung, jadi Google Play tidak harus mengenali
      // versi distribusinya. Tetap ikat token ke nama paket aplikasi EduTest.
      payload?.appIntegrity?.packageName === EXPECTED_PACKAGE_NAME &&
      payload?.deviceIntegrity?.deviceRecognitionVerdict?.includes("MEETS_DEVICE_INTEGRITY"),
    );
  } catch (error) {
    console.error("[PlayIntegrity] Verifikasi token gagal.", error instanceof Error ? error.message : "unknown error");
    return false;
  }
}

export async function createExamProofToken(
  userId: string,
  examId: string,
  expiresAt: Date,
): Promise<string> {
  const expiresInSeconds = Math.floor((expiresAt.getTime() - Date.now()) / 1000);
  if (expiresInSeconds <= 0) throw new Error("Batas waktu ujian sudah berakhir.");

  return new SignJWT({ proof: { userId, examId } })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${expiresInSeconds}s`)
    .sign(new TextEncoder().encode(getAuthSecretString()));
}

export async function verifyExamProofToken(
  token: string | undefined,
  userId: string,
  examId: string,
): Promise<boolean> {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(getAuthSecretString()));
    const proof = payload.proof as ExamProofClaims | undefined;
    return proof?.userId === userId && proof.examId === examId;
  } catch {
    return false;
  }
}
