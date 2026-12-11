"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  KeyRound,
  Loader2,
  Pencil,
  Search,
  UserRoundCheck,
  UserRoundX,
} from "lucide-react";
import { AddStudentDialog } from "@/components/dashboard/add-student-dialog";
import { EditStudentDialog } from "@/components/dashboard/edit-student-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  const [presence, setPresence] = useState<
    Record<string, { lastSeenAt: string | null; isActive: boolean }>
  >(() =>
    Object.fromEntries(
      groups.flatMap((group) =>
        group.students.map((student) => [
          student.id,
          { lastSeenAt: student.lastSeenAt, isActive: student.isActive },
        ])
      )
    )
  );
  const [presenceClock, setPresenceClock] = useState<number | null>(null);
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
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [statusTarget, setStatusTarget] = useState<{
    id: string;
    fullName: string;
    className: string;
  } | null>(null);
  const [updatingStudentId, setUpdatingStudentId] = useState<string | null>(null);
  const [studentActionMessage, setStudentActionMessage] = useState<string | null>(null);
  const [studentActionError, setStudentActionError] = useState<string | null>(null);

  useEffect(() => {
    let stopped = false;
    const refreshPresence = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch("/api/admin/students/presence", {
          credentials: "same-origin",
          cache: "no-store",
        });
        if (!response.ok) return;
        const data = (await response.json()) as {
          students?: Array<{ id: string; lastSeenAt: string | null; isActive: boolean }>;
        };
        if (stopped || !data.students) return;
        setPresence(
          Object.fromEntries(
            data.students.map((student) => [
              student.id,
              { lastSeenAt: student.lastSeenAt, isActive: student.isActive },
            ])
          )
        );
        setPresenceClock(Date.now());
      } catch {
        // Keep the last known presence state if polling briefly fails.
        setPresenceClock(Date.now());
      }
    };
    void refreshPresence();
    const interval = window.setInterval(() => void refreshPresence(), 30_000);
    document.addEventListener("visibilitychange", refreshPresence);
    return () => {
      stopped = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshPresence);
    };
  }, []);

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

  const handleStudentStatus = async (
    studentId: string,
    fullName: string,
    isActive: boolean
  ) => {
    setUpdatingStudentId(studentId);
    setStudentActionError(null);
    setStudentActionMessage(null);
    try {
      const response = await fetch(`/api/admin/students/${studentId}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        setStudentActionError(result.message ?? "Status siswa gagal diperbarui.");
        return false;
      }
      setStudentActionMessage(
        isActive
          ? `Akun ${fullName} diaktifkan kembali.`
          : `Akun ${fullName} dinonaktifkan. Riwayat ujian tetap tersimpan.`
      );
      setPresence((current) => ({
        ...current,
        [studentId]: {
          lastSeenAt: current[studentId]?.lastSeenAt ?? null,
          isActive,
        },
      }));
      router.refresh();
      return true;
    } catch {
      setStudentActionError("Koneksi bermasalah. Coba kembali.");
      return false;
    } finally {
      setUpdatingStudentId(null);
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
        {(studentActionMessage || studentActionError) && (
          <div
            role={studentActionError ? "alert" : "status"}
            className={`rounded-lg border px-4 py-3 text-sm ${
              studentActionError
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            {studentActionError ?? studentActionMessage}
          </div>
        )}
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
                  {group.students.map((student) => {
                    const currentPresence = presence[student.id];
                    const accountActive = currentPresence?.isActive ?? student.isActive;
                    const lastSeenAt = currentPresence
                      ? currentPresence.lastSeenAt
                      : student.lastSeenAt;
                    const online = Boolean(
                      accountActive &&
                        presenceClock !== null &&
                        lastSeenAt &&
                        presenceClock - new Date(lastSeenAt).getTime() <= 75_000
                    );
                    const statusLabel = !accountActive
                      ? "Dinonaktifkan"
                      : online
                        ? "Aktif"
                        : "Tidak Aktif";

                    return (
                      <div key={student.id} className="space-y-3">
                        <Card className="border-slate-200 bg-white shadow-none transition-colors hover:border-slate-400">
                        <div className="flex flex-col justify-between gap-4 p-5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs text-slate-500">Nama</p>
                              <p className="mt-1 truncate text-base font-semibold text-slate-900">
                                {student.fullName}
                              </p>
                            </div>
                            <Badge
                              variant={
                                !accountActive ? "outline" : online ? "success" : "muted"
                              }
                              className={
                                !accountActive
                                  ? "shrink-0 border-red-200 bg-red-50 text-red-700"
                                  : "shrink-0"
                              }
                            >
                              {statusLabel}
                            </Badge>
                          </div>

                          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                            <div>
                              <p className="text-xs text-slate-500">Nomor Bangku</p>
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

                          <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setStudentActionMessage(null);
                                setStudentActionError(null);
                                setEditingStudentId(student.id);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                            {accountActive ? (
                              null
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={updatingStudentId === student.id}
                                onClick={() => void handleStudentStatus(student.id, student.fullName, true)}
                              >
                                {updatingStudentId === student.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <UserRoundCheck className="h-3.5 w-3.5" />
                                )}
                                Aktifkan
                              </Button>
                            )}
                          </div>
                        </div>
                        </Card>
                        <EditStudentDialog
                          student={{ ...student, className: group.className }}
                          open={editingStudentId === student.id}
                          onOpenChange={(open) => {
                            if (!open) setEditingStudentId(null);
                          }}
                          onRequestDeactivate={() => setStatusTarget({
                            id: student.id,
                            fullName: student.fullName,
                            className: group.className,
                          })}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <Dialog
        open={Boolean(statusTarget)}
        onOpenChange={(open) => {
          if (!open && !updatingStudentId) setStatusTarget(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Nonaktifkan akun siswa?</DialogTitle>
            <DialogDescription>
              {statusTarget?.fullName} dari kelas {statusTarget?.className} tidak bisa login setelah dinonaktifkan. Riwayat percobaan dan hasil ujiannya tetap tersimpan, dan akun bisa diaktifkan kembali kapan saja.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setStatusTarget(null)} disabled={Boolean(updatingStudentId)}>
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={!statusTarget || Boolean(updatingStudentId)}
              onClick={async () => {
                if (!statusTarget) return;
                const succeeded = await handleStudentStatus(statusTarget.id, statusTarget.fullName, false);
                if (succeeded) {
                  setStatusTarget(null);
                  setEditingStudentId(null);
                }
              }}
            >
              {updatingStudentId ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserRoundX className="h-4 w-4" />}
              Nonaktifkan Siswa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
