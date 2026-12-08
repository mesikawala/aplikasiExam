"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, UserRoundX } from "lucide-react";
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
import { updateStudentSchema } from "@/lib/validations/student";
import type { AdminStudentRow } from "@/types/academic";

type EditableStudent = AdminStudentRow & { className: string };
type FieldName = "fullName" | "nisn" | "seatNumber" | "grade" | "majorCode";
type FieldErrors = Partial<Record<FieldName, string>>;

interface EditStudentDialogProps {
  student: EditableStudent;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRequestDeactivate: () => void;
}

export function EditStudentDialog({
  student,
  open,
  onOpenChange,
  onRequestDeactivate,
}: EditStudentDialogProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(student.fullName);
  const [nisn, setNisn] = useState(student.nisn);
  const [seatNumber, setSeatNumber] = useState(student.seatNumber === "-" ? "" : student.seatNumber);
  const [grade, setGrade] = useState<"X" | "XI" | "XII">(student.grade);
  const [majorCode, setMajorCode] = useState<"RPL" | "AKL">(student.majorCode);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFullName(student.fullName);
    setNisn(student.nisn);
    setSeatNumber(student.seatNumber === "-" ? "" : student.seatNumber);
    setGrade(student.grade);
    setMajorCode(student.majorCode);
    setErrors({});
    setServerError(null);
  }, [open, student]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);

    const parsed = updateStudentSchema.safeParse({
      fullName,
      nisn,
      seatNumber,
      grade,
      majorCode,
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
      const response = await fetch(`/api/admin/students/${student.id}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        setServerError(result.message ?? "Gagal memperbarui data siswa.");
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Data Siswa</DialogTitle>
          <DialogDescription>
            Perubahan NISN juga memperbarui identitas login siswa. Jika tingkat atau jurusan diubah, siswa akan berpindah kelas dan mengikuti ujian yang ditujukan untuk kelas tersebut.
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
            <Label htmlFor={`edit-student-name-${student.id}`}>Nama Lengkap</Label>
            <Input id={`edit-student-name-${student.id}`} value={fullName} onChange={(event) => setFullName(event.target.value)} />
            {errors.fullName && <p className="text-xs text-red-600">{errors.fullName}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`edit-student-seat-${student.id}`}>Nomor Bangku</Label>
              <Input id={`edit-student-seat-${student.id}`} value={seatNumber} onChange={(event) => setSeatNumber(event.target.value)} className="font-mono" />
              {errors.seatNumber && <p className="text-xs text-red-600">{errors.seatNumber}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`edit-student-nisn-${student.id}`}>NISN</Label>
              <Input id={`edit-student-nisn-${student.id}`} inputMode="numeric" value={nisn} onChange={(event) => setNisn(event.target.value)} className="font-mono" />
              {errors.nisn && <p className="text-xs text-red-600">{errors.nisn}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`edit-student-grade-${student.id}`}>Tingkat</Label>
              <select id={`edit-student-grade-${student.id}`} value={grade} onChange={(event) => setGrade(event.target.value as typeof grade)} className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
                <option value="X">Kelas X</option>
                <option value="XI">Kelas XI</option>
                <option value="XII">Kelas XII</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`edit-student-major-${student.id}`}>Jurusan</Label>
              <select id={`edit-student-major-${student.id}`} value={majorCode} onChange={(event) => setMajorCode(event.target.value as typeof majorCode)} className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
                <option value="RPL">RPL</option>
                <option value="AKL">AKL</option>
              </select>
            </div>
          </div>

          <DialogFooter>
            {student.isActive && (
              <Button
                type="button"
                variant="outline"
                className="mr-auto border-red-200 text-red-700 hover:border-red-300 hover:bg-red-50 hover:text-red-800"
                onClick={onRequestDeactivate}
                disabled={isSaving}
              >
                <UserRoundX className="h-4 w-4" />
                Nonaktifkan Siswa
              </Button>
            )}
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>Batal</Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              Simpan Perubahan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
