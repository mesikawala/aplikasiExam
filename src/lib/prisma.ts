import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Shared PrismaClient singleton configured for Supabase PostgreSQL.
 */
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

/**
 * Checks whether a real PostgreSQL / Supabase DATABASE_URL is configured
 * (excluding local/example placeholders).
 */
export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return false;
  if (
    url.includes("[PROJECT-REF]") ||
    url.includes("[PASSWORD]") ||
    url.includes("[YOUR-PASSWORD]")
  ) {
    return false;
  }
  if (
    url === "postgresql://postgres:postgres@localhost:5432/edutest?schema=public" &&
    process.env.FORCE_DB !== "true"
  ) {
    return false;
  }
  return true;
}
