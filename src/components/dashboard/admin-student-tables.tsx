"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, KeyRound, Loader2, Search } from "lucide-react";
import { AddStudentDialog } from "@/components/dashboard/add-student-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { AdminClassStudentGroup } from "@/types/academic";

interface AdminStudentTablesProps {
  groups: AdminClassStudentGroup[];
}

function formatExpiryTime(isoString: string | null): string | null {
  if (!isoString) return null;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function AdminStudentTables({ groups }: AdminStudentTablesProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [generatingGroupId, setGeneratingGroupId] = useState<string | null>(
    null
  );
  const [copiedGroupId, setCopiedGroupId] = useState<string | null>(null);
  const [tokenOverrides, setTokenOverrides] = useState<
    Record<string, { token: string; expiresAt: string }>
  >({});
  const [tokenError, setTokenError] = useState<{
    groupId: string;
    message: string;
  } | null>(null);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groups.map((group) => {
      const override = tokenOverrides[group.id];
      const activeToken = override?.token ?? group.activeToken;
      const tokenExpiresAt = override?.expiresAt ?? group.tokenExpiresAt;

      return {
        ...group,
        activeToken,
        tokenExpiresAt,
        students: !q
          ? group.students
          : group.students.filter(
              (student) =>
                student.fullName.toLowerCase().includes(q) ||
                student.nisn.toLowerCase().includes(q) ||
                student.seatNumber.toLowerCase().includes(q)
            ),
      };
    });
  }, [groups, query, tokenOverrides]);

  const handleGenerateToken = async (group: AdminClassStudentGroup) => {
    setTokenError(null);
    setGeneratingGroupId(group.id);

    try {
      const response = await fetch("/api/admin/classes/token", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grade: group.grade,
          majorCode: group.majorCode,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        setTokenError({
          groupId: group.id,
          message: data.message || "Gagal membuat token kelas.",
        });
        return;
      }

      setTokenOverrides((prev) => ({
        ...prev,
        [group.id]: {
          token: data.token,
          expiresAt: data.expiresAt,
        },
      }));
      router.refresh();
    } catch {
      setTokenError({
        groupId: group.id,
        message: "Gangguan jaringan saat membuat token kelas.",
      });
    } finally {
      setGeneratingGroupId(null);
    }
  };

  const handleCopyToken = async (groupId: string, token: string) => {
    try {
      await navigator.clipboard.writeText(token);
      setCopiedGroupId(groupId);
      window.setTimeout(() => {
        setCopiedGroupId((prev) => (prev === groupId ? null : prev));
      }, 1800);
    } catch {
      // Clipboard API fallback ignored cleanly
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl">
            Tabel Siswa
          </h1>
          <p className="text-sm text-slate-600">
            Daftar siswa berdasarkan kelas beserta nomor bangku, NISN, status aktif, dan token kelas
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama, NISN, atau bangku..."
              className="bg-white pl-9"
              aria-label="Cari nama, NISN, atau nomor bangku siswa"
            />
          </div>
          <AddStudentDialog />
        </div>
      </div>

      <div className="space-y-8">
        {filteredGroups.map((group) => {
          const expiryLabel = formatExpiryTime(group.tokenExpiresAt);
          const isGenerating = generatingGroupId === group.id;
          const isCopied = copiedGroupId === group.id;

          return (
            <section
              key={group.id}
              aria-labelledby={`kelas-${group.id}`}
              className="space-y-4"
            >
              {/* Nama kelas di kiri atas + kontrol Token Kelas di kanan */}
              <div className="flex flex-col gap-3 border-b border-slate-200 pb-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-baseline gap-3">
                  <h2
                    id={`kelas-${group.id}`}
                    className="text-xl font-semibold tracking-tight text-slate-900"
                  >
                    {group.className}
                  </h2>
                  <span className="text-xs text-slate-500">{group.major}</span>
                  <span className="rounded-md bg-[#edf2f5] px-2.5 py-0.5 text-xs font-medium tabular-nums text-[#174a78]">
                    {group.students.length} siswa
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {group.activeToken ? (
                    <div className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs">
                      <span className="text-slate-600">Token Kelas:</span>
                      <code className="font-mono text-sm font-bold tracking-wider text-[#174a78]">
                        {group.activeToken}
                      </code>
                      {expiryLabel && (
                        <span className="text-[11px] text-slate-500">
                          s/d {expiryLabel} WIB
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyToken(group.id, group.activeToken!)
                        }
                        className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded-md text-[#174a78] hover:bg-blue-100 cursor-pointer"
                        aria-label={`Salin token kelas ${group.className}`}
                        title="Salin token"
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500">
                      Belum ada token aktif
                    </span>
                  )}

                  <Button
                    type="button"
                    size="sm"
                    variant={group.activeToken ? "outline" : "default"}
                    disabled={isGenerating}
                    onClick={() => handleGenerateToken(group)}
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Membuat...
                      </>
                    ) : (
                      <>
                        <KeyRound className="h-3.5 w-3.5" />
                        {group.activeToken ? "Reset Token" : "Buat Token"}
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {tokenError?.groupId === group.id && (
                <p className="text-xs font-medium text-red-600">
                  {tokenError.message}
                </p>
              )}

              {/* Daftar siswa berjejer menjadi kotak-kotak di bawah nama kelas */}
              {group.students.length === 0 ? (
                <Card className="border-slate-200 bg-white shadow-none">
                  <div className="px-6 py-8 text-center text-sm text-slate-500">
                    {query.trim()
                      ? `Tidak ada siswa yang cocok di kelas ${group.className}`
                      : `Belum ada data siswa di kelas ${group.className}`}
                  </div>
                </Card>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {group.students.map((student) => (
                    <Card
                      key={student.id}
                      className="border-slate-200 bg-white shadow-none transition-colors hover:border-slate-400"
                    >
                      <div className="flex flex-col justify-between gap-4 p-5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs text-slate-500">Nama</p>
                            <p className="mt-1 truncate text-base font-semibold text-slate-900">
                              {student.fullName}
                            </p>
                          </div>
                          <Badge
                            variant={student.isActive ? "success" : "muted"}
                            className="shrink-0"
                          >
                            {student.isActive ? "Aktif" : "Tidak Aktif"}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                          <div>
                            <p className="text-xs text-slate-500">
                              Nomor Bangku
                            </p>
                            <p className="mt-0.5 font-mono text-xs font-medium text-slate-800">
                              {student.seatNumber}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">NISN</p>
                            <p className="mt-0.5 font-mono text-xs font-medium text-slate-800">
                              {student.nisn}
                            </p>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
