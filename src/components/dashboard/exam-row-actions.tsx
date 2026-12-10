"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ExamLifecycleStatus } from "@/types/academic";

type ExamAction = "publish" | "archive";

interface ExamRowActionsProps {
  examinationId: string;
  title: string;
  status: ExamLifecycleStatus;
  endAt?: string;
  isAdmin?: boolean;
  disabled?: boolean;
  compact?: boolean;
}

export function ExamRowActions({
  examinationId,
  title,
  status,
  isAdmin = false,
  disabled = false,
  compact = false,
}: ExamRowActionsProps) {
  const router = useRouter();
  const [action, setAction] = useState<ExamAction | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canArchive = isAdmin && status === "PUBLISHED";

  if (disabled || status === "ARCHIVED") return null;

  const submitAction = async () => {
    if (!action) return;
    setError(null);
    setIsSaving(true);
    try {
      const response = await fetch(`/api/admin/exams/${encodeURIComponent(examinationId)}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        setError(result.message ?? "Perubahan status ujian gagal.");
        return;
      }
      setAction(null);
      router.refresh();
    } catch {
      setError("Koneksi bermasalah. Coba lagi sebentar.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <div className="flex items-center gap-1.5">
      {status === "DRAFT" ? (
        <Button
          type="button"
          size="sm"
          title="Terbitkan ujian"
          aria-label="Terbitkan ujian"
          className={compact ? "h-7 w-7 gap-0 px-1 xl:h-8 xl:w-auto xl:gap-2 xl:px-3" : undefined}
          onClick={() => { setError(null); setAction("publish"); }}
        >
          <Send className="h-3.5 w-3.5" />
          <span className={compact ? "hidden xl:inline" : undefined}>Terbitkan</span>
        </Button>
      ) : canArchive ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          title="Hapus dari daftar"
          aria-label="Hapus dari daftar"
          className={compact ? "h-7 w-7 gap-0 px-1 xl:h-8 xl:w-auto xl:gap-2 xl:px-3" : undefined}
          onClick={() => { setError(null); setAction("archive"); }}
        >
          <Archive className="h-3.5 w-3.5" />
          <span className={compact ? "hidden xl:inline" : undefined}>Hapus</span>
        </Button>
      ) : null}
      </div>

      <Dialog
        open={action !== null}
        onOpenChange={(open) => {
          if (!open && !isSaving) {
            setAction(null);
            setError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {action === "publish" ? "Terbitkan ujian?" : "Hapus ujian dari daftar?"}
            </DialogTitle>
            <DialogDescription className="pt-1 leading-relaxed">
              {action === "publish"
                ? `“${title}” akan terlihat oleh siswa yang dituju sesuai jadwal ujian.`
                : `“${title}” akan diarsipkan dan tidak tampil lagi di daftar aktif. Data jawaban dan hasil siswa tetap disimpan.`}
            </DialogDescription>
          </DialogHeader>
          {error && (
            <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAction(null)} disabled={isSaving}>
              Batal
            </Button>
            <Button
              type="button"
              variant={action === "archive" ? "destructive" : "default"}
              onClick={() => void submitAction()}
              disabled={isSaving}
            >
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {action === "publish" ? "Terbitkan Ujian" : "Hapus dari Daftar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
