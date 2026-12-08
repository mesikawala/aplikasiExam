"use client";

import { ChevronDown } from "lucide-react";

interface SubjectMultiSelectProps {
  subjects: Array<{ id: string; name: string }>;
  selectedIds: string[];
  onChange: (subjectId: string) => void;
}

export function SubjectMultiSelect({
  subjects,
  selectedIds,
  onChange,
}: SubjectMultiSelectProps) {
  const selectedSubjects = subjects.filter((subject) =>
    selectedIds.includes(subject.id)
  );
  const selectedLabel =
    selectedSubjects.length === 0
      ? "Pilih mata pelajaran"
      : selectedSubjects.length === 1
        ? selectedSubjects[0].name
        : `${selectedSubjects.length} mata pelajaran dipilih`;

  if (subjects.length === 0) {
    return (
      <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500">
        Belum ada mata pelajaran aktif.
      </p>
    );
  }

  return (
    <details className="group">
      <summary className="flex h-10 cursor-pointer list-none items-center justify-between gap-3 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus-visible:ring-2 focus-visible:ring-blue-600 [&::-webkit-details-marker]:hidden">
        <span className={selectedSubjects.length ? "truncate" : "truncate text-slate-500"}>
          {selectedLabel}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-1 max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
        {subjects.map((subject) => (
          <label
            key={subject.id}
            className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-50"
          >
            <input
              type="checkbox"
              checked={selectedIds.includes(subject.id)}
              onChange={() => onChange(subject.id)}
              className="h-4 w-4 rounded border-slate-300 accent-[#174a78]"
            />
            <span>{subject.name}</span>
          </label>
        ))}
      </div>
    </details>
  );
}
