import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  randomInt,
} from "node:crypto";

const TOKEN_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Returns the signing/encryption secret.
 * In production, AUTH_SECRET is strictly required to prevent weak default fallbacks.
 */
export function getAuthSecretString(): string {
  const secret = process.env.AUTH_SECRET?.trim();
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SECRET wajib diatur (minimal 16 karakter) di environment produksi."
    );
  }
  return "edutest-local-dev-secret-change-in-production-min-32-chars";
}

function getAesKey(): Buffer {
  return createHash("sha256").update(getAuthSecretString()).digest();
}

/**
 * Generates an unambiguous uppercase alphanumeric token (e.g. "K7M4P9").
 */
export function generateReadableToken(length = 6): string {
  let result = "";
  for (let i = 0; i < length; i += 1) {
    result += TOKEN_ALPHABET[randomInt(0, TOKEN_ALPHABET.length)];
  }
  return result;
}

/**
 * Encrypts a short secret with AES-256-GCM for reversible server-side admin display.
 */
export function encryptSecretText(plainText: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getAesKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

/**
 * Decrypts an AES-256-GCM payload produced by encryptSecretText, or returns null if invalid.
 */
export function decryptSecretText(payload: string | null | undefined): string | null {
  if (!payload) return null;
  try {
    const parts = payload.split(".");
    if (parts.length !== 3) return null;
    const [ivPart, tagPart, dataPart] = parts;
    const iv = Buffer.from(ivPart, "base64url");
    const tag = Buffer.from(tagPart, "base64url");
    const encrypted = Buffer.from(dataPart, "base64url");

    const decipher = createDecipheriv("aes-256-gcm", getAesKey(), iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    return null;
  }
}

