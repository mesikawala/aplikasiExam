"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, Clock3, Loader2, ShieldAlert, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type Violation = {
  id: string;
  reason: "SPLIT_SCREEN" | "APP_BACKGROUND" | "HEARTBEAT_TIMEOUT";
  status: "PENDING" | "APPROVED" | "REJECTED";
  detectedAt: string;
  resolvedAt: string | null;
  adminNote: string | null;
  student: { nisn: string | null; class: { name: string; gradeLevel: number }; user: { fullName: string } };
  examination: { title: string; subject: { name: string } };
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

export function AdminViolationsDashboard() {
  const [violations, setViolations] = useState<Violation[]>([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const refreshInFlight = useRef(false);

  const loadViolations = useCallback(async () => {
    if (refreshInFlight.current) return;
    refreshInFlight.current = true;
    try {
      const response = await fetch("/api/admin/violations", { cache: "no-store", credentials: "same-origin" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message ?? "Daftar pelanggaran gagal dimuat.");
      setViolations(result.violations as Violation[]);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Daftar pelanggaran gagal dimuat.");
    } finally {
      setLoading(false);
      refreshInFlight.current = false;
    }
  }, []);

  useEffect(() => {
    void loadViolations();
    const refresh = window.setInterval(() => {
      if (!document.hidden) void loadViolations();
    }, 5_000);
    return () => window.clearInterval(refresh);
  }, [loadViolations]);

  const pendingCount = useMemo(() => violations.filter((item) => item.status === "PENDING").length, [violations]);

  async function decide(violationId: string, decision: "APPROVED" | "REJECTED") {
    setWorkingId(violationId);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/violations", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ violationId, decision }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message ?? "Keputusan gagal disimpan.");
      setMessage(result.message);
      await loadViolations();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Keputusan gagal disimpan.");
    } finally {
      setWorkingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#174a78]">Pengawasan ujian</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">Pelanggaran</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">Tinjau kejadian split-screen atau siswa yang meninggalkan aplikasi saat ujian berlangsung.</p>
        </div>
        <Badge variant={pendingCount ? "warning" : "secondary"}>{pendingCount} menunggu persetujuan</Badge>
      </header>

      {message && <div role="status" className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">{message}</div>}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
          <span className="flex size-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700"><ShieldAlert className="size-4" /></span>
          <div><h2 className="font-semibold text-slate-900">Riwayat pelanggaran</h2><p className="text-sm text-slate-500">Pelanggaran yang masih pending akan mengunci percobaan ujian.</p></div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 px-4 py-16 text-sm text-slate-500"><Loader2 className="size-4 animate-spin" />Memuat pelanggaran…</div>
        ) : violations.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-16 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-slate-100 text-slate-500"><Check className="size-5" /></span>
            <p className="mt-3 font-medium text-slate-800">Belum ada pelanggaran</p>
            <p className="mt-1 text-sm text-slate-500">Kejadian selama ujian akan tercatat di sini.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {violations.map((violation) => (
              <article key={violation.id} className="grid gap-4 px-5 py-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{violation.student.user.fullName}</h3>
                    <Badge variant={violation.status === "PENDING" ? "warning" : violation.status === "APPROVED" ? "success" : "muted"}>
                      {violation.status === "PENDING" ? "Menunggu" : violation.status === "APPROVED" ? "Disetujui" : "Ditolak"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{violation.student.class.name}{violation.student.nisn ? ` · NISN ${violation.student.nisn}` : ""} · {violation.examination.title}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5"><AlertTriangle className="size-3.5" />{violation.reason === "SPLIT_SCREEN" ? "Split-screen terdeteksi" : violation.reason === "APP_BACKGROUND" ? "Aplikasi ditinggalkan lebih dari 5 detik" : "Sinyal ujian terputus lebih dari 75 detik"}</span>
                    <span className="inline-flex items-center gap-1.5"><Clock3 className="size-3.5" />{formatDate(violation.detectedAt)}</span>
                    <span>{violation.examination.subject.name}</span>
                  </div>
                  {violation.adminNote && <p className="mt-2 text-xs text-slate-500">Catatan: {violation.adminNote}</p>}
                </div>
                {violation.status === "PENDING" && (
                  <div className="flex flex-wrap gap-2 lg:justify-end">
                    <Button size="sm" onClick={() => void decide(violation.id, "APPROVED")} disabled={workingId === violation.id}>
                      {workingId === violation.id ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}Izinkan lanjut
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => void decide(violation.id, "REJECTED")} disabled={workingId === violation.id}>
                      <X className="size-4" />Tolak
                    </Button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
