"use client";

import { useMemo, useState } from "react";
import { BookOpen, Search, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PUBLIC_SUBJECTS } from "@/data/mock-data";

const CATEGORIES = ["Semua", "Kejuruan", "Umum"] as const;

export function SubjectCatalog() {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState<(typeof CATEGORIES)[number]>("Semua");

  const filteredSubjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PUBLIC_SUBJECTS.filter((subject) => {
      const matchesCategory =
        selectedCategory === "Semua" || subject.category === selectedCategory;
      const matchesQuery =
        !q ||
        subject.name.toLowerCase().includes(q) ||
        subject.code.toLowerCase().includes(q) ||
        subject.description.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [query, selectedCategory]);

  return (
    <section id="mata-pelajaran" className="bg-slate-50 py-14 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Kurikulum Sekolah
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Daftar Mata Pelajaran
            </h2>
            <p className="text-sm text-slate-600">
              Mata pelajaran umum dan kejuruan yang diujikan melalui sistem EduTest CBT.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white p-1">
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    selectedCategory === category
                      ? "bg-blue-700 text-white"
                      : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari mata pelajaran..."
                className="pl-9 bg-white"
                aria-label="Cari mata pelajaran"
              />
            </div>
          </div>
        </div>

        {filteredSubjects.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-slate-500">
              Tidak ditemukan mata pelajaran yang sesuai dengan filter saat ini.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSubjects.map((subject) => (
              <Card
                key={subject.id}
                className="flex flex-col justify-between border-slate-200 bg-white transition-colors hover:border-blue-300"
              >
                <CardHeader className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-blue-50 px-2.5 py-1 font-mono text-xs font-semibold text-blue-700 border border-blue-100">
                      {subject.code}
                    </span>
                    <Badge variant="outline">{subject.category}</Badge>
                  </div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <BookOpen className="h-4 w-4 shrink-0 text-blue-700" />
                    {subject.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm leading-relaxed text-slate-600">
                    {subject.description}
                  </p>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <span>{subject.gradeLevel}</span>
                    <span className="flex items-center gap-1 font-medium text-slate-700">
                      <Users className="h-3.5 w-3.5 text-blue-700" />
                      {subject.teacherCount} Guru
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

