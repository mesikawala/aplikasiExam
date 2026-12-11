"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, KeyRound, Loader2, Plus, RefreshCw } from "lucide-react";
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
import { createTeacherSchema } from "@/lib/validations/teacher";

interface AddTeacherDialogProps {
  subjects: Array<{ id: string; name: string }>;
  classes: Array<{ id: string; name: string }>;
  disabled?: boolean;
}

type FieldName = "fullName" | "email" | "nuptk" | "phone" | "subjectIds" | "classId" | "token";
type FieldErrors = Partial<Record<FieldName, string>>;

export function AddTeacherDialog({
  subjects,
  classes,
  disabled = false,
}: AddTeacherDialogProps) {
  const router = useRouter();
  const homeroomClasses = classes.filter((item) =>
    /^(X|XI|XII)\s+(RPL|AKL)$/i.test(item.name.trim())
  );
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [nuptk, setNuptk] = useState("");
  const [phone, setPhone] = useState("");
  const [token, setToken] = useState("");
  const [isGeneratingToken, setIsGeneratingToken] = useState(false);
  const [subjectIds, setSubjectIds] = useState<string[]>([]);
  const [classId, setClassId] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const resetForm = () => {
    setFullName("");
    setEmail("");
    setNuptk("");
    setPhone("");
    setToken("");
    setSubjectIds([]);
    setClassId("");
    setErrors({});
    setServerError(null);
    setSuccessMessage(null);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) resetForm();
  };

  const toggleSubject = (subjectId: string) => {
    setSubjectIds((current) =>
      current.includes(subjectId)
        ? current.filter((id) => id !== subjectId)
        : [...current, subjectId]
    );
  };

  const handleGenerateToken = async () => {
    setServerError(null);
    setIsGeneratingToken(true);
    try {
      const response = await fetch("/api/admin/teachers/token", {
        method: "POST",
        credentials: "same-origin",
      });
      const result = await response.json();
      if (!response.ok || !result.success || typeof result.token !== "string") {
        setServerError(result.message ?? "Gagal membuat token guru.");
        return;
      }
      setToken(result.token);
    } catch {
      setServerError("Koneksi bermasalah. Token belum berhasil dibuat.");
    } finally {
      setIsGeneratingToken(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);
    const parsed = createTeacherSchema.safeParse({
      fullName,
      email,
      nuptk,
      phone,
      subjectIds,
      classId,
      token,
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
      const response = await fetch("/api/admin/teachers", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        setServerError(result.message ?? "Gagal menyimpan data guru.");
        return;
      }
      setSuccessMessage(result.message ?? "Data guru berhasil disimpan.");
      router.refresh();
    } catch {
      setServerError("Koneksi bermasalah. Coba simpan kembali.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)} disabled={disabled}>
        <Plus className="h-4 w-4" />
        Tambah Guru
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          {successMessage ? (
            <>
              <DialogHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                  <Check className="h-5 w-5" />
                </div>
                <DialogTitle>Guru berhasil ditambahkan</DialogTitle>
                <DialogDescription>{successMessage}</DialogDescription>
              </DialogHeader>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600">
                Guru masuk menggunakan nama persis seperti terdaftar. Masukkan token ini pada kolom NISN dan biarkan kolom Token kosong. Admin juga bisa melihat token kembali lewat Edit.
                <div className="mt-2 rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-base font-semibold tracking-wider text-slate-900">
                  {token}
                </div>
              </div>
              <DialogFooter>
                <Button type="button" onClick={() => handleOpenChange(false)}>
                  Selesai
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Tambah Guru</DialogTitle>
                <DialogDescription>
                  Isi profil dan buat token login sebelum menyimpan guru.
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
                  <Label htmlFor="teacher-full-name">Nama Guru</Label>
                  <Input
                    id="teacher-full-name"
                    autoComplete="name"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    placeholder="Nama lengkap guru"
                  />
                  {errors.fullName && <p className="text-xs text-red-600">{errors.fullName}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="teacher-email">Email (opsional)</Label>
                  <Input
                    id="teacher-email"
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
                    <Label htmlFor="teacher-nuptk">NUPTK</Label>
                    <Input
                      id="teacher-nuptk"
                      value={nuptk}
                      onChange={(event) => setNuptk(event.target.value)}
                      placeholder="Masukkan NUPTK"
                      className="font-mono"
                    />
                    {errors.nuptk && <p className="text-xs text-red-600">{errors.nuptk}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="teacher-phone">Nomor Telepon (opsional)</Label>
                    <Input
                      id="teacher-phone"
                      type="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="08xxxxxxxxxx"
                    />
                    {errors.phone && <p className="text-xs text-red-600">{errors.phone}</p>}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="teacher-login-token">Token Login</Label>
                  <div className="flex gap-2">
                    <Input
                      id="teacher-login-token"
                      value={token}
                      readOnly
                      placeholder="Klik Acak Token sebelum menyimpan"
                      className="font-mono font-semibold tracking-wider placeholder:font-sans placeholder:text-xs placeholder:tracking-normal"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void handleGenerateToken()}
                      disabled={isGeneratingToken || isSaving}
                      className="shrink-0"
                    >
                      {isGeneratingToken ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : token ? (
                        <RefreshCw className="h-4 w-4" />
                      ) : (
                        <KeyRound className="h-4 w-4" />
                      )}
                      {token ? "Acak Ulang" : "Acak Token"}
                    </Button>
                  </div>
                  <p className="text-xs text-slate-500">
                    Token wajib dibuat sebelum data guru disimpan. Admin dapat melihatnya kembali lewat Edit.
                  </p>
                  {errors.token && <p className="text-xs text-red-600">{errors.token}</p>}
                </div>

                <fieldset className="space-y-1.5">
                  <legend className="mb-1.5 text-sm font-medium text-slate-800">Mata Pelajaran</legend>
                  <SubjectMultiSelect
                    subjects={subjects}
                    selectedIds={subjectIds}
                    onChange={toggleSubject}
                  />
                  {errors.subjectIds && <p className="text-xs text-red-600">{errors.subjectIds}</p>}
                </fieldset>

                <div className="space-y-1.5">
                  <Label htmlFor="teacher-homeroom-class">Wali Kelas (opsional)</Label>
                  <select
                    id="teacher-homeroom-class"
                    value={classId}
                    onChange={(event) => setClassId(event.target.value)}
                    className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <option value="">Tidak ditentukan</option>
                    {homeroomClasses.map((item) => (
                      <option key={item.id} value={item.id}>{item.name}</option>
                    ))}
                  </select>
                  {homeroomClasses.length === 0 && (
                    <p className="text-xs text-slate-500">Belum ada kelas RPL atau AKL pada tahun ajaran aktif.</p>
                  )}
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={isSaving}>
                    Batal
                  </Button>
                  <Button type="submit" disabled={isSaving || disabled || !token}>
                    {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                    Simpan Guru
                  </Button>
                </DialogFooter>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
