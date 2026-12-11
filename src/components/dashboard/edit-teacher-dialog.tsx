"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Clipboard, Eye, Loader2, RotateCcw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubjectMultiSelect } from "@/components/dashboard/subject-multi-select";
import { teacherProfileSchema } from "@/lib/validations/teacher";

interface TeacherForEdit {
  id: string;
  fullName: string;
  email: string;
  nuptk: string;
  phone: string;
  subjectIds: string[];
  homeroomClassId: string;
}

interface EditTeacherDialogProps {
  teacher: TeacherForEdit;
  subjects: Array<{ id: string; name: string }>;
  classes: Array<{ id: string; name: string }>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type FieldName = "fullName" | "email" | "nuptk" | "phone" | "subjectIds" | "classId";
type FieldErrors = Partial<Record<FieldName, string>>;

export function EditTeacherDialog({
  teacher,
  subjects,
  classes,
  open,
  onOpenChange,
}: EditTeacherDialogProps) {
  const router = useRouter();
  const homeroomClasses = useMemo(
    () => classes.filter((item) => /^(X|XI|XII)\s+(RPL|AKL)$/i.test(item.name.trim())),
    [classes]
  );
  const [fullName, setFullName] = useState(teacher.fullName);
  const [email, setEmail] = useState(teacher.email);
  const [nuptk, setNuptk] = useState(teacher.nuptk);
  const [phone, setPhone] = useState(teacher.phone);
  const [subjectIds, setSubjectIds] = useState(teacher.subjectIds);
  const [classId, setClassId] = useState(teacher.homeroomClassId);
  const [token, setToken] = useState<string | null>(null);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isLoadingToken, setIsLoadingToken] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isResetConfirming, setIsResetConfirming] = useState(false);
  const [isResettingToken, setIsResettingToken] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFullName(teacher.fullName);
    setEmail(teacher.email);
    setNuptk(teacher.nuptk);
    setPhone(teacher.phone);
    setSubjectIds(teacher.subjectIds);
    setClassId(teacher.homeroomClassId);
    setToken(null);
    setTokenError(null);
    setCopied(false);
    setIsResetConfirming(false);
    setErrors({});
    setServerError(null);
  }, [open, teacher]);

  const toggleSubject = (subjectId: string) => {
    setSubjectIds((current) =>
      current.includes(subjectId)
        ? current.filter((id) => id !== subjectId)
        : [...current, subjectId]
    );
  };

  const handleViewToken = async () => {
    setIsLoadingToken(true);
    setTokenError(null);
    try {
      const response = await fetch(`/api/admin/teachers/${teacher.id}`, {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok || !result.success || typeof result.token !== "string") {
        setTokenError(result.message ?? "Token guru tidak dapat dibuka.");
        return;
      }
      setToken(result.token);
    } catch {
      setTokenError("Koneksi bermasalah. Token belum dapat dimuat.");
    } finally {
      setIsLoadingToken(false);
    }
  };

  const handleResetToken = async () => {
    setIsResettingToken(true);
    setTokenError(null);
    try {
      const response = await fetch(`/api/admin/teachers/${teacher.id}/token`, {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok || !result.success || typeof result.token !== "string") {
        setTokenError(result.message ?? "Token guru gagal direset.");
        return;
      }
      setToken(result.token);
      setCopied(false);
      setIsResetConfirming(false);
    } catch {
      setTokenError("Koneksi bermasalah. Token guru belum direset.");
    } finally {
      setIsResettingToken(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);
    if (classId && !homeroomClasses.some((item) => item.id === classId)) {
      setErrors({ classId: "Pilih kelas umum RPL/AKL tingkat X–XII, atau pilih Tidak ditentukan." });
      return;
    }
    const parsed = teacherProfileSchema.safeParse({
      fullName,
      email,
      nuptk,
      phone,
      subjectIds,
      classId,
    });
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as FieldName | undefined;
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSaving(true);
    try {
      const response = await fetch(`/api/admin/teachers/${teacher.id}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        setServerError(result.message ?? "Gagal memperbarui data guru.");
        return;
      }
      onOpenChange(false);
      router.refresh();
    } catch {
      setServerError("Koneksi bermasalah. Coba simpan kembali.");
    } finally {
      setIsSaving(false);
    }
  };

  const copyToken = async () => {
    if (!token) return;
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setTokenError("Token gagal disalin. Pilih dan salin token secara manual.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Guru</DialogTitle>
          <DialogDescription>
            Perbarui profil guru atau buka kembali token login yang tersimpan.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {serverError && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor={`edit-teacher-name-${teacher.id}`}>Nama Guru</Label>
            <Input id={`edit-teacher-name-${teacher.id}`} value={fullName} onChange={(event) => setFullName(event.target.value)} />
            {errors.fullName && <p className="text-xs text-red-600">{errors.fullName}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`edit-teacher-email-${teacher.id}`}>Email (opsional)</Label>
            <Input
              id={`edit-teacher-email-${teacher.id}`}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nama@contoh.com"
            />
            {errors.email && <p className="text-xs text-red-600">{errors.email}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`edit-teacher-nuptk-${teacher.id}`}>NUPTK</Label>
              <Input id={`edit-teacher-nuptk-${teacher.id}`} value={nuptk} onChange={(event) => setNuptk(event.target.value)} className="font-mono" />
              {errors.nuptk && <p className="text-xs text-red-600">{errors.nuptk}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`edit-teacher-phone-${teacher.id}`}>Nomor Telepon (opsional)</Label>
              <Input id={`edit-teacher-phone-${teacher.id}`} type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
              {errors.phone && <p className="text-xs text-red-600">{errors.phone}</p>}
            </div>
          </div>

          <fieldset className="space-y-1.5">
            <legend className="mb-1.5 text-sm font-medium text-slate-800">Mata Pelajaran</legend>
            <SubjectMultiSelect
              subjects={subjects}
              selectedIds={subjectIds}
              onChange={toggleSubject}
            />
          </fieldset>

          <div className="space-y-1.5">
            <Label htmlFor={`edit-teacher-class-${teacher.id}`}>Wali Kelas (opsional)</Label>
            <select
              id={`edit-teacher-class-${teacher.id}`}
              value={classId}
              onChange={(event) => {
                setClassId(event.target.value);
                if (errors.classId) {
                  setErrors((current) => ({ ...current, classId: undefined }));
                }
              }}
              className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <option value="">Tidak ditentukan</option>
              {classId && !homeroomClasses.some((item) => item.id === classId) && (
                <option value={classId} disabled>Kelas tersimpan tidak tersedia — pilih ulang</option>
              )}
              {homeroomClasses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            {errors.classId && <p className="text-xs text-red-600">{errors.classId}</p>}
          </div>

          <section className="space-y-2 rounded-lg border border-slate-200 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-800">Token Login</p>
                <p className="text-xs text-slate-500">Hanya ditampilkan setelah diminta.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => void handleViewToken()} disabled={isLoadingToken || isResettingToken || isResetConfirming}>
                  {isLoadingToken ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Eye className="h-3.5 w-3.5" />}
                  Lihat Token
                </Button>
                {!isResetConfirming && (
                  <Button type="button" size="sm" variant="outline" onClick={() => { setTokenError(null); setIsResetConfirming(true); }} disabled={isResettingToken}>
                    <RotateCcw className="h-3.5 w-3.5" />Reset Token
                  </Button>
                )}
              </div>
            </div>
            {isResetConfirming && (
              <div className="space-y-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
                <p>Reset akan langsung membatalkan token lama. Guru harus memakai token baru untuk login berikutnya.</p>
                <div className="flex justify-end gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => setIsResetConfirming(false)} disabled={isResettingToken}>Batal</Button>
                  <Button type="button" size="sm" variant="destructive" onClick={() => void handleResetToken()} disabled={isResettingToken}>
                    {isResettingToken ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
                    {isResettingToken ? "Mereset…" : "Ya, reset token"}
                  </Button>
                </div>
              </div>
            )}
            {token && (
              <div className="flex items-center gap-2">
                <Input readOnly value={token} className="font-mono font-semibold tracking-wider" aria-label="Token login guru" />
                <Button type="button" size="icon" variant="outline" onClick={() => void copyToken()} aria-label={copied ? "Token disalin" : "Salin token"} title={copied ? "Tersalin" : "Salin token"}>
                  {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Clipboard className="h-4 w-4" />}
                </Button>
              </div>
            )}
            {tokenError && <p role="alert" className="text-xs text-red-600">{tokenError}</p>}
          </section>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>Batal</Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Simpan Perubahan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
