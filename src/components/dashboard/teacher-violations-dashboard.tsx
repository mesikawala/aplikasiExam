"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Check, Clock3, Loader2, ShieldAlert, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface TeacherViolationItem {
  id: string;
  examinationId: string;
  reason: "SPLIT_SCREEN" | "APP_BACKGROUND" | "HEARTBEAT_TIMEOUT";
  status: "PENDING" | "APPROVED" | "REJECTED";
  detectedAt: string;
  resolvedAt: string | null;
  resolvedByName: string | null;
  attemptActive: boolean;
  student: { nisn: string | null; className: string; fullName: string };
  examination: { title: string; subjectName: string };
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

function statusLabel(status: TeacherViolationItem["status"]) {
  if (status === "PENDING") return "Menunggu keputusan";
  if (status === "APPROVED") return "Diizinkan";
  return "Ditolak";
}

export function TeacherViolationsDashboard({
  teacherName,
  initialViolations,
  className,
}: {
  teacherName: string;
  className: string;
  initialViolations: TeacherViolationItem[];
}) {
  const [violations, setViolations] = useState(initialViolations);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<TeacherViolationItem | null>(null);

  const loadViolations = useCallback(async () => {
    try {
      const response = await fetch("/api/guru/pelanggaran", {
        credentials: "same-origin",
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message ?? "Pelanggaran gagal dimuat.");
      setViolations(result.violations as TeacherViolationItem[]);
      setLoadError(null);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Pelanggaran gagal dimuat.");
    }
  }, []);

  useEffect(() => {
    const refresh = window.setInterval(() => {
      if (!document.hidden) void loadViolations();
    }, 5_000);
    return () => window.clearInterval(refresh);
  }, [loadViolations]);

  const pendingCount = violations.filter((item) => item.status === "PENDING").length;

  async function decide(violation: TeacherViolationItem, decision: "APPROVED" | "REJECTED") {
    setWorkingId(violation.id);
    setMessage(null);
    try {
      const response = await fetch("/api/guru/pelanggaran", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ violationId: violation.id, decision }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message ?? "Keputusan gagal disimpan.");
      const resolvedAt = new Date().toISOString();
      setViolations((current) => current.map((item) => item.id === violation.id
        ? { ...item, status: decision, resolvedAt, resolvedByName: teacherName, attemptActive: decision === "APPROVED" ? false : item.attemptActive }
        : item));
      setMessage(result.message);
      setRejecting(null);
      void loadViolations();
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
          <p className="text-sm font-medium text-[#174a78]">Pengawasan kelas {className} · {teacherName}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">Pelanggaran</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">Tinjau kejadian dan putuskan permintaan siswa di kelas yang tokennya kamu gunakan saat login.</p>
        </div>
        <Badge variant={pendingCount ? "warning" : "secondary"}>{pendingCount} menunggu keputusan</Badge>
      </header>

      {message && <p role="status" className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">{message}</p>}
      {loadError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{loadError}</p>}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
          <span className="flex size-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700"><ShieldAlert className="size-4" /></span>
          <div>
            <h2 className="font-semibold text-slate-900">Riwayat pelanggaran ujian</h2>
            <p className="text-sm text-slate-500">Kelas {className} · Maksimal 100 riwayat terbaru</p>
          </div>
        </div>

        {violations.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-16 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-slate-100 text-slate-500"><Check className="size-5" /></span>
            <p className="mt-3 font-medium text-slate-800">Belum ada riwayat pelanggaran</p>
            <p className="mt-1 text-sm text-slate-500">Catatan pelanggaran siswa kelas {className} akan muncul di sini.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {violations.map((violation) => (
              <article key={violation.id} className="flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{violation.student.fullName}</h3>
                    <Badge variant={violation.status === "PENDING" ? "warning" : violation.status === "APPROVED" ? "success" : "muted"}>{statusLabel(violation.status)}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    {violation.student.className}{violation.student.nisn ? ` · NISN ${violation.student.nisn}` : ""} · {violation.examination.title}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span>{violation.examination.subjectName}</span>
                    <span className="inline-flex items-center gap-1.5"><AlertTriangle className="size-3.5" />{violation.reason === "SPLIT_SCREEN" ? "Split-screen terdeteksi" : violation.reason === "APP_BACKGROUND" ? "Aplikasi ditinggalkan lebih dari 5 detik" : "Sinyal ujian terputus lebih dari 75 detik"}</span>
                    <span className="inline-flex items-center gap-1.5"><Clock3 className="size-3.5" />{formatDate(violation.detectedAt)}</span>
                  </div>
                  {violation.resolvedAt && <p className="mt-2 text-xs text-slate-500">Diproses {formatDate(violation.resolvedAt)}{violation.resolvedByName ? ` oleh ${violation.resolvedByName}` : ""}</p>}
                </div>

                {(violation.status === "PENDING" || (violation.status === "REJECTED" && violation.attemptActive)) && (
                  <div className="flex shrink-0 flex-wrap gap-2 lg:justify-end">
                    <Button size="sm" onClick={() => void decide(violation, "APPROVED")} disabled={workingId === violation.id}>
                      {workingId === violation.id ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                      {violation.status === "REJECTED" ? "Izinkan kembali" : "Izinkan lanjut"}
                    </Button>
                    {violation.status === "PENDING" && (
                      <Button size="sm" variant="outline" onClick={() => setRejecting(violation)} disabled={workingId === violation.id}>
                        <X className="size-4" />Tolak
                      </Button>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <Dialog open={Boolean(rejecting)} onOpenChange={(open) => { if (!open && !workingId) setRejecting(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tolak izin melanjutkan ujian?</DialogTitle>
            <DialogDescription className="pt-1 leading-relaxed">
              {rejecting?.student.fullName} akan terkunci dari percobaan ujian ini. Selama waktu ujian aktif, keputusan ini dapat dibatalkan dengan tombol “Izinkan kembali”.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRejecting(null)} disabled={Boolean(workingId)}>Kembali</Button>
            <Button type="button" variant="destructive" onClick={() => rejecting && void decide(rejecting, "REJECTED")} disabled={Boolean(workingId)}>
              {workingId && <Loader2 className="size-4 animate-spin" />}
              Tolak siswa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function TeacherViolationAccessMessage({ title, message }: { title: string; message: string }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><ShieldAlert className="size-4" /></span>
        <div>
          <h1 className="font-semibold text-slate-950">{title}</h1>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">{message}</p>
        </div>
      </div>
    </section>
  );
}
