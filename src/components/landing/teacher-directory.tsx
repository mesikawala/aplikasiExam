"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PUBLIC_TEACHERS } from "@/data/mock-data";
import { getInitials } from "@/lib/utils";

export function TeacherDirectory() {
  const [query, setQuery] = useState("");

  const filteredTeachers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PUBLIC_TEACHERS;
    return PUBLIC_TEACHERS.filter(
      (t) =>
        t.fullName.toLowerCase().includes(q) ||
        t.nip.toLowerCase().includes(q) ||
        t.subjects.some((s) => s.toLowerCase().includes(q)) ||
        (t.homeroomClass?.toLowerCase().includes(q) ?? false)
    );
  }, [query]);

  return (
    <section id="daftar-guru" className="border-b border-slate-200 bg-white py-14 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Direktori Pengajar
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Daftar Guru
            </h2>
            <p className="text-sm text-slate-600">
              Tenaga pendidik aktif yang mengampu mata pelajaran di lingkungan sekolah.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama guru atau mapel..."
              className="pl-9"
              aria-label="Cari daftar guru"
            />
          </div>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-500">
              Menampilkan {filteredTeachers.length} dari {PUBLIC_TEACHERS.length} guru (Data contoh Tahap 1)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama Guru</TableHead>
                  <TableHead>NIP</TableHead>
                  <TableHead>Mata Pelajaran</TableHead>
                  <TableHead>Wali Kelas</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTeachers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-slate-500">
                      Tidak ditemukan guru yang sesuai dengan pencarian &quot;{query}&quot;.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTeachers.map((teacher) => (
                    <TableRow key={teacher.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback>{getInitials(teacher.fullName)}</AvatarFallback>
                          </Avatar>
                          <span className="font-medium text-slate-900">
                            {teacher.fullName}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-slate-500">
                        {teacher.nip}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1.5">
                          {teacher.subjects.map((subject) => (
                            <Badge key={subject} variant="secondary">
                              {subject}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="text-slate-600">
                        {teacher.homeroomClass ?? "-"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="success">{teacher.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

