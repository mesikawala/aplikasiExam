import { AddTeacherDialog } from "@/components/dashboard/add-teacher-dialog";
import { TeacherRowActions } from "@/components/dashboard/teacher-row-actions";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface AdminTeacherRow {
  id: string;
  fullName: string;
  email: string;
  nuptk: string | null;
  subjects: string[];
  homeroomClass: string | null;
  phone: string;
  subjectIds: string[];
  homeroomClassId: string;
}

interface AdminTeacherTableProps {
  teachers: AdminTeacherRow[];
  subjects: Array<{ id: string; name: string }>;
  classes: Array<{ id: string; name: string; homeroomTeacherId: string | null }>;
  databaseReady: boolean;
  loadError?: string | null;
}

export function AdminTeacherTable({
  teachers,
  subjects,
  classes,
  databaseReady,
  loadError = null,
}: AdminTeacherTableProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl">
          Guru
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Daftar guru, mata pelajaran yang diampu, dan wali kelas.
        </p>
      </div>

      {!databaseReady && (
        <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Database belum dikonfigurasi. Data guru belum dapat disimpan.
        </div>
      )}
      {loadError && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {loadError}
        </div>
      )}

      <Card className="overflow-hidden shadow-none">
        <CardHeader className="gap-4 border-b border-slate-200 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <CardTitle>Daftar Guru</CardTitle>
            <CardDescription>{teachers.length} guru terdaftar</CardDescription>
          </div>
          <AddTeacherDialog
            subjects={subjects}
            classes={classes.filter((item) => !item.homeroomTeacherId)}
            disabled={!databaseReady || Boolean(loadError)}
          />
        </CardHeader>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama Guru</TableHead>
              <TableHead>NUPTK</TableHead>
              <TableHead>Mata Pelajaran</TableHead>
              <TableHead>Wali Kelas</TableHead>
              <TableHead>Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {teachers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-36 text-center text-slate-500">
                  {loadError ? "Data guru belum dapat dimuat." : "Belum ada data guru."}
                </TableCell>
              </TableRow>
            ) : (
              teachers.map((teacher) => (
                <TableRow key={teacher.id}>
                  <TableCell className="font-medium text-slate-900">{teacher.fullName}</TableCell>
                  <TableCell className="font-mono text-xs">{teacher.nuptk ?? "—"}</TableCell>
                  <TableCell>
                    {teacher.subjects.length > 0
                      ? teacher.subjects.join(", ")
                      : "Belum ditentukan"}
                  </TableCell>
                  <TableCell>{teacher.homeroomClass ?? "—"}</TableCell>
                  <TableCell>
                    <TeacherRowActions
                      teacher={{
                        id: teacher.id,
                        fullName: teacher.fullName,
                        email: teacher.email,
                        nuptk: teacher.nuptk ?? "",
                        phone: teacher.phone,
                        subjectIds: teacher.subjectIds,
                        homeroomClassId: teacher.homeroomClassId,
                      }}
                      subjects={subjects}
                      classes={classes}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
