"use client";

import { useMemo } from "react";
import { AddStudentDialog } from "@/components/dashboard/add-student-dialog";
import { RandomTokenDialog } from "@/components/dashboard/random-token-dialog";
import { StatCard } from "@/components/dashboard/stat-card";
import {
  Card,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
import { ADMIN_CLASS_GROUPS, matchesClassGroup } from "@/config/classes";
import type { AdminAcademicRecord, DashboardStatItem } from "@/types/academic";

interface AdminOverviewProps {
  stats: DashboardStatItem[];
  records: AdminAcademicRecord[];
}

export function AdminOverview({ stats, records }: AdminOverviewProps) {
  const academicYear = records[0]?.academicYear;

  const classCards = useMemo(
    () =>
      ADMIN_CLASS_GROUPS.map((group) => {
        const matchingRecords = records.filter((record) =>
          matchesClassGroup(record.className, record.major, group)
        );
        const homeroomTeachers = [
          ...new Set(
            matchingRecords
              .map((record) => record.homeroomTeacher)
              .filter((name) => name && name !== "Belum ditentukan")
          ),
        ];

        return {
          ...group,
          id: `${group.grade}-${group.code}`,
          className: `${group.grade} ${group.code}`,
          matchingRecords,
          studentCount: matchingRecords.reduce(
            (total, record) => total + record.studentCount,
            0
          ),
          activeExams: matchingRecords.reduce(
            (total, record) => total + record.activeExams,
            0
          ),
          homeroomLabel:
            homeroomTeachers.length === 0
              ? "Belum ditentukan"
              : homeroomTeachers.length === 1
                ? homeroomTeachers[0]
                : `${homeroomTeachers.length} wali kelas`,
        };
      }),
    [records]
  );

  const dashboardStats = stats.flatMap((stat) => {
    if (stat.id === "total-teachers") return [];

    if (stat.id === "total-classes") {
      const majorCount = new Set(ADMIN_CLASS_GROUPS.map((group) => group.code)).size;

      return [
        {
          ...stat,
          label: "Total Kelas",
          value: String(ADMIN_CLASS_GROUPS.length),
          helper: "Tingkat X, XI, dan XII",
        },
        {
          id: "total-majors",
          label: "Total Jurusan",
          value: String(majorCount),
          helper: "RPL dan AKL",
          iconName: "book-open" as const,
        },
      ];
    }

    return [stat];
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          {academicYear && (
            <p className="text-sm text-slate-600">Tahun ajaran {academicYear}</p>
          )}
          <h1 className="text-3xl font-medium tracking-tight text-slate-900 sm:text-4xl">
            Dashboard Admin
          </h1>
          <p className="text-sm text-slate-600">
            Ringkasan kelas dan data akademik sekolah
          </p>
        </div>

        <div className="flex w-full flex-wrap justify-end gap-2 sm:w-auto">
          <AddStudentDialog />
          <RandomTokenDialog />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {dashboardStats.map((stat) => (
          <StatCard key={stat.id} stat={stat} />
        ))}
      </div>

      <section aria-labelledby="admin-class-groups" className="space-y-5">
        <div className="space-y-2">
          <h2
            id="admin-class-groups"
            className="text-xl font-medium tracking-tight text-slate-900"
          >
            Kelas dan jurusan
          </h2>
          <CardDescription>
            RPL dan AKL untuk tingkat X, XI, dan XII
          </CardDescription>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {classCards.map((item) => (
            <Card
              key={item.id}
              className="border-slate-200 bg-white shadow-none transition-colors hover:border-slate-400"
            >
              <div className="flex min-h-[200px] flex-col p-6">
                <div>
                  <CardTitle className="text-2xl font-medium">
                    {item.className}
                  </CardTitle>
                  <p className="mt-1 text-sm leading-5 text-slate-600">
                    {item.major}
                  </p>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-200 pt-4">
                  <div>
                    <p className="text-xs text-slate-600">Siswa</p>
                    <p className="mt-1 text-lg font-medium tabular-nums text-slate-900">
                      {item.studentCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-600">Ujian aktif</p>
                    <p className="mt-1 text-lg font-medium tabular-nums text-slate-900">
                      {item.activeExams}
                    </p>
                  </div>
                </div>

                <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-xs">
                  <span className="text-slate-600">Wali kelas</span>
                  <span
                    className="max-w-[70%] truncate text-right text-slate-700"
                    title={item.homeroomLabel}
                  >
                    {item.homeroomLabel}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
