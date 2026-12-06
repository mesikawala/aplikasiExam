interface AttemptEntry {
  count: number;
  windowStart: number;
}

const MAX_ATTEMPTS = 10;
const WINDOW_MS = 5 * 60 * 1000; // 5 menit

const globalForRateLimit = globalThis as unknown as {
  loginAttempts?: Map<string, AttemptEntry>;
};

const attemptsStore =
  globalForRateLimit.loginAttempts ?? new Map<string, AttemptEntry>();

if (process.env.NODE_ENV !== "production") {
  globalForRateLimit.loginAttempts = attemptsStore;
}

export function getClientRateLimitKey(
  request: Request,
  identifier: string
): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0].trim() : "unknown-ip";
  return `${ip}::${identifier.trim().toLowerCase()}`;
}

export function checkLoginRateLimit(key: string): {
  allowed: boolean;
  retryAfterSec: number;
} {
  const now = Date.now();
  const entry = attemptsStore.get(key);
  if (!entry) {
    return { allowed: true, retryAfterSec: 0 };
  }

  if (now - entry.windowStart > WINDOW_MS) {
    attemptsStore.delete(key);
    return { allowed: true, retryAfterSec: 0 };
  }

  if (entry.count >= MAX_ATTEMPTS) {
    const remainingMs = WINDOW_MS - (now - entry.windowStart);
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil(remainingMs / 1000)),
    };
  }

  return { allowed: true, retryAfterSec: 0 };
}

export function recordFailedLoginAttempt(key: string): void {
  const now = Date.now();
  const entry = attemptsStore.get(key);
  if (!entry || now - entry.windowStart > WINDOW_MS) {
    attemptsStore.set(key, { count: 1, windowStart: now });
  } else {
    attemptsStore.set(key, {
      count: entry.count + 1,
      windowStart: entry.windowStart,
    });
  }

  if (attemptsStore.size > 2000) {
    for (const [k, v] of attemptsStore.entries()) {
      if (now - v.windowStart > WINDOW_MS) {
        attemptsStore.delete(k);
      }
    }
  }
}

export function clearLoginRateLimit(key: string): void {
  attemptsStore.delete(key);
}

