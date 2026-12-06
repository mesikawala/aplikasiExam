export const GRADE_TO_LEVEL: Record<"X" | "XI" | "XII", number> = {
  X: 10,
  XI: 11,
  XII: 12,
};

export const MAJOR_NAMES: Record<"RPL" | "AKL", string> = {
  RPL: "Rekayasa Perangkat Lunak",
  AKL: "Akuntansi & Keuangan Lembaga",
};

export const ADMIN_CLASS_GROUPS = [
  {
    grade: "X",
    code: "RPL",
    major: "Rekayasa Perangkat Lunak",
  },
  {
    grade: "X",
    code: "AKL",
    major: "Akuntansi & Keuangan Lembaga",
  },
  {
    grade: "XI",
    code: "RPL",
    major: "Rekayasa Perangkat Lunak",
  },
  {
    grade: "XI",
    code: "AKL",
    major: "Akuntansi & Keuangan Lembaga",
  },
  {
    grade: "XII",
    code: "RPL",
    major: "Rekayasa Perangkat Lunak",
  },
  {
    grade: "XII",
    code: "AKL",
    major: "Akuntansi & Keuangan Lembaga",
  },
] as const;

export type AdminClassGroup = (typeof ADMIN_CLASS_GROUPS)[number];

/**
 * Matches a database class record name & major string to one of the 6 class groups.
 */
export function matchesClassGroup(
  className: string,
  majorName: string | null | undefined,
  group: AdminClassGroup
): boolean {
  const grade = className.match(/^(XII|XI|X)\b/i)?.[1].toUpperCase();
  const searchable = `${className} ${majorName ?? ""}`.toLowerCase();
  const matchesMajor =
    group.code === "RPL"
      ? searchable.includes("rpl") ||
        searchable.includes("rekayasa perangkat lunak")
      : searchable.includes("akl") || searchable.includes("akuntansi");

  return grade === group.grade && matchesMajor;
}
