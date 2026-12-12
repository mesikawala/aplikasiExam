import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { getAuthSecretString } from "@/lib/auth/crypto";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

const MAX_ATTEMPTS = 10;
const WINDOW_MS = 5 * 60 * 1000;

interface AttemptEntry {
  count: number;
  windowStart: number;
}

const localAttempts = new Map<string, AttemptEntry>();

export type LoginRateLimitStatus = {
  allowed: boolean;
  retryAfterSec: number;
  storageUnavailable?: boolean;
};

function getTrustedClientIp(request: Request): string {
  let value: string | null = null;

  if (process.env.VERCEL === "1") {
    // Vercel documents this system header as the client IP and overwrites the
    // forwarded header to prevent clients from spoofing their own address.
    value = request.headers.get("x-vercel-forwarded-for");
  } else if (process.env.NODE_ENV !== "production") {
    value = request.headers.get("x-forwarded-for");
  } else {
    // On other hosts, configure this only when the trusted reverse proxy
    // overwrites the selected header before forwarding requests to the app.
    const trustedHeader = process.env.TRUSTED_CLIENT_IP_HEADER?.trim().toLowerCase();
    if (trustedHeader && /^[a-z0-9-]+$/.test(trustedHeader)) {
      value = request.headers.get(trustedHeader);
    }
  }

  const ip = value?.split(",")[0]?.trim();
  return ip && isIP(ip) ? ip : "unknown-ip";
}

export function getClientRateLimitKey(
  request: Request,
  identifier: string,
): string {
  const ip = getTrustedClientIp(request);
  return `${ip}::${identifier.trim().toLowerCase()}`;
}

function hashRateLimitKey(key: string): string {
  return createHmac("sha256", getAuthSecretString()).update(key).digest("hex");
}

function consumeLocalAttempt(key: string): LoginRateLimitStatus {
  const now = Date.now();
  if (localAttempts.size > 2000 && Math.random() < 0.05) {
    for (const [storedKey, storedEntry] of localAttempts) {
      if (now - storedEntry.windowStart >= WINDOW_MS) localAttempts.delete(storedKey);
    }
  }
  const entry = localAttempts.get(key);
  if (!entry || now - entry.windowStart >= WINDOW_MS) {
    localAttempts.set(key, { count: 1, windowStart: now });
    return { allowed: true, retryAfterSec: 0 };
  }

  entry.count += 1;
  if (entry.count > MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((WINDOW_MS - (now - entry.windowStart)) / 1000)),
    };
  }

  return { allowed: true, retryAfterSec: 0 };
}

/**
 * Atomically consumes one login attempt in shared Postgres storage. The local
 * map is retained only for a developer's DB-less local demo; production fails
 * closed if shared storage is not configured or unavailable.
 */
export async function consumeLoginRateLimit(key: string): Promise<LoginRateLimitStatus> {
  if (!isDatabaseConfigured()) {
    if (process.env.NODE_ENV === "production") {
      return { allowed: false, retryAfterSec: 60, storageUnavailable: true };
    }
    return consumeLocalAttempt(key);
  }

  const now = new Date();
  const windowStartCutoff = new Date(now.getTime() - WINDOW_MS);
  const expiresAt = new Date(now.getTime() + WINDOW_MS);

  try {
    const rows = await prisma.$queryRaw<Array<{ attempts: number; windowStartedAt: Date }>>`
      INSERT INTO "LoginRateLimit" (
        "keyHash", "attempts", "windowStartedAt", "expiresAt", "updatedAt"
      ) VALUES (
        ${hashRateLimitKey(key)}, 1, ${now}, ${expiresAt}, ${now}
      )
      ON CONFLICT ("keyHash") DO UPDATE SET
        "attempts" = CASE
          WHEN "LoginRateLimit"."windowStartedAt" <= ${windowStartCutoff} THEN 1
          ELSE "LoginRateLimit"."attempts" + 1
        END,
        "windowStartedAt" = CASE
          WHEN "LoginRateLimit"."windowStartedAt" <= ${windowStartCutoff} THEN ${now}
          ELSE "LoginRateLimit"."windowStartedAt"
        END,
        "expiresAt" = CASE
          WHEN "LoginRateLimit"."windowStartedAt" <= ${windowStartCutoff} THEN ${expiresAt}
          ELSE "LoginRateLimit"."expiresAt"
        END,
        "updatedAt" = ${now}
      RETURNING "attempts", "windowStartedAt"
    `;

    const entry = rows[0];
    if (!entry) throw new Error("Rate-limit storage did not return the updated counter.");

    // Expired keys are removed occasionally so random usernames cannot grow
    // this table forever. The indexed expiry makes this cleanup bounded.
    if (Math.random() < 0.01) {
      await prisma.loginRateLimit
        .deleteMany({ where: { expiresAt: { lte: now } } })
        .catch((error) => {
          console.error("[LoginRateLimit] Could not clean expired counters:", error);
        });
    }

    const retryAfterSec = Math.max(
      1,
      Math.ceil((entry.windowStartedAt.getTime() + WINDOW_MS - now.getTime()) / 1000),
    );
    return entry.attempts > MAX_ATTEMPTS
      ? { allowed: false, retryAfterSec }
      : { allowed: true, retryAfterSec: 0 };
  } catch (error) {
    console.error("[LoginRateLimit] Shared rate-limit storage is unavailable:", error);
    if (process.env.NODE_ENV !== "production" && !process.env.VERCEL) {
      return consumeLocalAttempt(key);
    }
    return { allowed: false, retryAfterSec: 60, storageUnavailable: true };
  }
}

export async function clearLoginRateLimit(key: string): Promise<void> {
  if (!isDatabaseConfigured()) {
    localAttempts.delete(key);
    return;
  }

  try {
    await prisma.loginRateLimit.deleteMany({ where: { keyHash: hashRateLimitKey(key) } });
  } catch (error) {
    // A failed reset must not turn an otherwise successful login into a failure.
    console.error("[LoginRateLimit] Could not clear the successful-login counter:", error);
    if (process.env.NODE_ENV !== "production" && !process.env.VERCEL) {
      localAttempts.delete(key);
    }
  }
}
