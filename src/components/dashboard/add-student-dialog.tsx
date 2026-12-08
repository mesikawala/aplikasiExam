"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Loader2, Plus } from "lucide-react";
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
import { createStudentSchema } from "@/lib/validations/student";

type FormErrors = Partial<
  Record<"fullName" | "seatNumber" | "nisn" | "grade" | "majorCode", string>
>;

interface CreatedStudentInfo {
  fullName: string;
  className: string;
}

export function AddStudentDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const [fullName, setFullName] = useState("");
  const [seatNumber, setSeatNumber] = useState("");
  const [nisn, setNisn] = useState("");
  const [createdStudent, setCreatedStudent] = useState<CreatedStudentInfo | null>(null);
  const [grade, setGrade] = useState<"X" | "XI" | "XII">("X");
  const [majorCode, setMajorCode] = useState<"RPL" | "AKL">("RPL");

  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = () => {
    setFullName("");
    setSeatNumber("");
    setNisn("");
    setCreatedStudent(null);
    setGrade("X");
    setMajorCode("RPL");
    setFieldErrors({});
    setServerError(null);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      resetForm();
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setServerError(null);

    const parsed = createStudentSchema.safeParse({
      fullName,
      seatNumber,
      nisn,
      grade,
      majorCode,
    });

    if (!parsed.success) {
      const nextErrors: FormErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FormErrors | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/admin/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setServerError(data.message || "Gagal menambahkan siswa.");
        setIsSubmitting(false);
        return;
      }

      setIsSubmitting(false);
      setCreatedStudent(data.student ? {
        fullName: data.student.fullName,
        className: data.student.className,
      } : null);
      router.refresh();
    } catch {
      setServerError("Terjadi gangguan jaringan. Silakan coba kembali.");
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => handleOpenChange(true)}
        className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-full bg-[#174a78] px-4 text-sm font-medium text-white transition-colors hover:bg-[#123c63] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#174a78] focus-visible:ring-offset-2"
      >
        <span>Tambah Siswa</span>
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[#174a78]">
          <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
        </span>
      </button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-md">
          {createdStudent ? (
            <>
              <DialogHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                  <Check className="h-5 w-5" />
                </div>
                <DialogTitle>Siswa berhasil ditambahkan</DialogTitle>
                <DialogDescription>
                  {createdStudent.fullName} · Kelas {createdStudent.className}
                </DialogDescription>
              </DialogHeader>
              <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-900">
                Data siswa sudah tersimpan. Siswa login menggunakan Nama, NISN, dan Token Kelas yang dibuat di halaman Tabel Siswa.
              </div>
              <DialogFooter>
                <Button type="button" onClick={() => handleOpenChange(false)}>Selesai</Button>
              </DialogFooter>
            </>
          ) : (
          <>
          <DialogHeader>
            <DialogTitle>Tambah Siswa Baru</DialogTitle>
            <DialogDescription>
              Lengkapi data siswa di bawah ini untuk disimpan langsung ke database.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {serverError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="student-fullName">Nama Lengkap</Label>
              <Input
                id="student-fullName"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (fieldErrors.fullName) {
                    setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                  }
                }}
                placeholder="Contoh: Ajis Pratama"
              />
              {fieldErrors.fullName && (
                <p className="text-xs text-red-600">{fieldErrors.fullName}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="student-seatNumber">Nomor Bangku</Label>
                <Input
                  id="student-seatNumber"
                  value={seatNumber}
                  onChange={(e) => {
                    setSeatNumber(e.target.value);
                    if (fieldErrors.seatNumber) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        seatNumber: undefined,
                      }));
                    }
                  }}
                  placeholder="03-186-043-6"
                  className="font-mono"
                />
                {fieldErrors.seatNumber && (
                  <p className="text-xs text-red-600">{fieldErrors.seatNumber}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="student-nisn">NISN</Label>
                <Input
                  id="student-nisn"
                  inputMode="numeric"
                  value={nisn}
                  onChange={(e) => {
                    setNisn(e.target.value);
                    if (fieldErrors.nisn) {
                      setFieldErrors((prev) => ({ ...prev, nisn: undefined }));
                    }
                  }}
                  placeholder="0081234567"
                  className="font-mono"
                />
                {fieldErrors.nisn && (
                  <p className="text-xs text-red-600">{fieldErrors.nisn}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="student-grade">Kelas</Label>
                <select
                  id="student-grade"
                  value={grade}
                  onChange={(e) =>
                    setGrade(e.target.value as "X" | "XI" | "XII")
                  }
                  className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <option value="X">Kelas X</option>
                  <option value="XI">Kelas XI</option>
                  <option value="XII">Kelas XII</option>
                </select>
                {fieldErrors.grade && (
                  <p className="text-xs text-red-600">{fieldErrors.grade}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="student-major">Jurusan</Label>
                <select
                  id="student-major"
                  value={majorCode}
                  onChange={(e) =>
                    setMajorCode(e.target.value as "RPL" | "AKL")
                  }
                  className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <option value="RPL">RPL</option>
                  <option value="AKL">AKL</option>
                </select>
                {fieldErrors.majorCode && (
                  <p className="text-xs text-red-600">{fieldErrors.majorCode}</p>
                )}
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isSubmitting}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  "Simpan Siswa"
                )}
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

