"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function RandomTokenDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState("");
  const [studentCount, setStudentCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const generateToken = async () => {
    setGenerating(true);
    setError(null);
    setToken("");
    setCopied(false);
    try {
      const response = await fetch("/api/admin/students/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Gagal membuat token.");
      setToken(data.loginToken);
      setStudentCount(data.studentCount);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal membuat token login.");
    } finally {
      setGenerating(false);
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setToken("");
      setError(null);
      setCopied(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => handleOpenChange(true)}
        className="inline-flex h-10 cursor-pointer items-center rounded-full border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#174a78] focus-visible:ring-offset-2"
      >
        Acak Token
      </button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Token login siswa</DialogTitle>
            <DialogDescription>
              Membuat token aktif untuk seluruh kelas (berlaku 2 jam). Token baru otomatis menggantikan token sebelumnya.
            </DialogDescription>
          </DialogHeader>

          {token ? (
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-800">Token untuk {studentCount} siswa</p>
              <div className="flex items-center justify-between gap-3">
                <code className="select-all text-lg font-semibold tracking-wider text-slate-950">{token}</code>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(token);
                      setCopied(true);
                    } catch {
                      setError("Token belum tersalin. Pilih lalu salin token secara manual.");
                    }
                  }}
                >
                  {copied ? <Check /> : <Copy />}
                  {copied ? "Tersalin" : "Salin"}
                </Button>
              </div>
              <p className="text-xs leading-5 text-slate-500">
                Bagikan token ini ke siswa untuk masuk menggunakan Nama, NISN, dan Token. Anda juga bisa membuat token berbeda per kelas di halaman Tabel Siswa.
              </p>
            </div>
          ) : (
            <Button type="button" className="w-full" onClick={generateToken} disabled={generating}>
              {generating ? <Loader2 className="animate-spin" /> : null}
              {generating ? "Membuat token..." : "Buat token untuk semua siswa"}
            </Button>
          )}

          {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>Tutup</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
