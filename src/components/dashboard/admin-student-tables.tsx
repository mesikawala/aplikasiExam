"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { AddStudentDialog } from "@/components/dashboard/add-student-dialog";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { AdminClassStudentGroup } from "@/types/academic";

interface AdminStudentTablesProps {
  groups: AdminClassStudentGroup[];
}

export function AdminStudentTables({ groups }: AdminStudentTablesProps) {
  const [query, setQuery] = useState("");

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;

    return groups.map((group) => ({
      ...group,
      students: group.students.filter(
        (student) =>
          student.fullName.toLowerCase().includes(q) ||
          student.nisn.toLowerCase().includes(q) ||
          student.seatNumber.toLowerCase().includes(q)
      ),
    }));
  }, [groups, query]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl">
            Tabel Siswa
          </h1>
          <p className="text-sm text-slate-600">
            Daftar siswa berdasarkan kelas beserta nomor bangku, NISN, dan status aktif
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama, NISN, atau bangku..."
              className="bg-white pl-9"
              aria-label="Cari nama, NISN, atau nomor bangku siswa"
            />
          </div>
          <AddStudentDialog />
        </div>
      </div>

      <div className="space-y-8">
        {filteredGroups.map((group) => (
          <section
            key={group.id}
            aria-labelledby={`kelas-${group.id}`}
            className="space-y-4"
          >
            {/* Nama kelas di kiri atas */}
            <div className="flex flex-wrap items-baseline gap-3 border-b border-slate-200 pb-3">
              <h2
                id={`kelas-${group.id}`}
                className="text-xl font-semibold tracking-tight text-slate-900"
              >
                {group.className}
              </h2>
              <span className="text-xs text-slate-500">{group.major}</span>
              <span className="rounded-md bg-[#edf2f5] px-2.5 py-0.5 text-xs font-medium tabular-nums text-[#174a78]">
                {group.students.length} siswa
              </span>
            </div>

            {/* Daftar siswa berjejer menjadi kotak-kotak di bawah nama kelas */}
            {group.students.length === 0 ? (
              <Card className="border-slate-200 bg-white shadow-none">
                <div className="px-6 py-8 text-center text-sm text-slate-500">
                  {query.trim()
                    ? `Tidak ada siswa yang cocok di kelas ${group.className}`
                    : `Belum ada data siswa di kelas ${group.className}`}
                </div>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {group.students.map((student) => (
                  <Card
                    key={student.id}
                    className="border-slate-200 bg-white shadow-none transition-colors hover:border-slate-400"
                  >
                    <div className="flex flex-col justify-between gap-4 p-5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs text-slate-500">Nama</p>
                          <p className="mt-1 truncate text-base font-semibold text-slate-900">
                            {student.fullName}
                          </p>
                        </div>
                        <Badge
                          variant={student.isActive ? "success" : "muted"}
                          className="shrink-0"
                        >
                          {student.isActive ? "Aktif" : "Tidak Aktif"}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                        <div>
                          <p className="text-xs text-slate-500">Nomor Bangku</p>
                          <p className="mt-0.5 font-mono text-xs font-medium text-slate-800">
                            {student.seatNumber}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">NISN</p>
                          <p className="mt-0.5 font-mono text-xs font-medium text-slate-800">
                            {student.nisn}
                          </p>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
