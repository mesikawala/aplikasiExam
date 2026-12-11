"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScheduleInlineEditor } from "@/components/dashboard/schedule-inline-editor";
import type { SchoolScheduleData, ScheduleRow, ScheduleSubject, RoomSupervisor } from "@/lib/schedule/types";

function roomSupervisors(teachers: string[]): RoomSupervisor[] {
  return teachers.map((teacher, index) => ({ room: index + 1, teacher }));
}

const mondayMorning = roomSupervisors([
  "Wagimin, S.Pd.",
  "Rohmat Salam, S.Pd.I",
  "Etri Nurashih, S.Pd.",
  "Ahmad Shodikin",
  "Nur Baiti, S.E.",
]);
const mondayAfternoon = roomSupervisors([
  "Etri Nurashih, S.Pd.",
  "Ahmad Shodikin",
  "Wagimin, S.Pd.",
  "Nur Baiti, S.E.",
  "Rohmat Salam, S.Pd.I",
]);
const tuesdayMorning = roomSupervisors([
  "Hasan Ma'arif, M.Pd.I",
  "Daeng Yodaniako, S.Pd.",
  "Ahmad Rifai, S.Kom.",
  "Ahmad Shodikin",
  "Hasan Ma'arif, M.Pd.I",
]);
const tuesdayAfternoon = roomSupervisors([
  "Hasan Ma'arif, M.Pd.I",
  "Daeng Yodaniako, S.Pd.",
  "Ahmad Rifai, S.Kom.",
  "Ahmad Shodikin",
  "Ika Puspitasari, S.Pd.",
]);
const wednesdayMorning = roomSupervisors([
  "Saji M. Sholeh, S.Pd.I",
  "Riyanto, S.Kom.",
  "Nur Baiti, S.E.",
  "Ati Apriana, S.Kom.",
  "Lia Safitri, S.Pd.",
]);
const wednesdayAfternoon = roomSupervisors([
  "Riyanto, S.Kom.",
  "Ati Apriana, S.Kom.",
  "Nur Baiti, S.E.",
  "Lia Safitri, S.Pd.",
  "Saji M. Sholeh, S.Pd.I",
]);
const thursdayMorning = roomSupervisors([
  "Hasan Ma'arif, M.Pd.I",
  "Badrus Sholeh, S.Pd.I",
  "Yeni Setiawati, S.Pd.",
  "Ngafiudin",
  "Ati Apriana, S.Kom.",
]);
const thursdayAfternoon = roomSupervisors([
  "Hasan Ma'arif, M.Pd.I",
  "Ngafiudin",
  "Badrus Sholeh, S.Pd.I",
  "Yeni Setiawati, S.Pd.",
  "Ati Apriana, S.Kom.",
]);
const fridayMorning = roomSupervisors([
  "Lia Safitri, S.Pd.",
  "Riyanto, S.Kom.",
  "Ahmad Mansur, S.Pd.",
  "Ika Puspitasari, S.Pd.",
  "Etri Nurashih, S.Pd.",
]);
const fridayAfternoon = roomSupervisors([
  "Ahmad Mansur, S.Pd.",
  "Ika Puspitasari, S.Pd.",
  "Etri Nurashih, S.Pd.",
  "Riyanto, S.Kom.",
  "Lia Safitri, S.Pd.",
]);
const saturdayMorning = roomSupervisors([
  "Ahmad Rifai, S.Kom.",
  "A. Syariful Anam, S.Pd.",
  "Dewi Susilaningsih, S.E.",
  "Badrus Sholeh, S.Pd.I",
  "Slamet Riyadi, S.Pd.",
]);
const saturdayAfternoon = roomSupervisors([
  "Dewi Susilaningsih, S.E.",
  "Badrus Sholeh, S.Pd.I",
  "Slamet Riyadi, S.Pd.",
  "Yeni Setiawati, S.Pd.",
  "Ati Apriana, S.Kom.",
]);

const scheduleRows: ScheduleRow[] = [
  { day: "Senin", date: "30 November 2026", time: "07.30–08.30", subjects: [{ name: "Bahasa Indonesia" }], supervisors: mondayMorning },
  { day: "Senin", date: "30 November 2026", time: "08.30–09.30", subjects: [{ name: "Spreadsheet", classes: "X AKL" }, { name: "Akuntansi Keuangan", classes: "XI–XII AKL" }], supervisors: mondayMorning },
  { day: "Senin", date: "30 November 2026", time: "09.30–10.00", subjects: [{ name: "Istirahat" }], supervisors: [], isBreak: true },
  { day: "Senin", date: "30 November 2026", time: "10.00–11.00", subjects: [{ name: "Etika Profesi", classes: "X AKL" }, { name: "K3LH", classes: "X RPL" }, { name: "Tajwid", classes: "XI–XII" }], supervisors: mondayAfternoon },
  { day: "Selasa", date: "1 Desember 2026", time: "07.30–08.30", subjects: [{ name: "ASWAJA" }], supervisors: tuesdayMorning },
  { day: "Selasa", date: "1 Desember 2026", time: "08.30–09.30", subjects: [{ name: "Pemrograman Perangkat Bergerak", classes: "RPL" }], supervisors: tuesdayMorning },
  { day: "Selasa", date: "1 Desember 2026", time: "09.30–10.00", subjects: [{ name: "Istirahat" }], supervisors: [], isBreak: true },
  { day: "Selasa", date: "1 Desember 2026", time: "10.00–11.00", subjects: [{ name: "Bahasa Lampung", classes: "XI–XII" }, { name: "Sejarah Indonesia", classes: "X AKL & RPL" }], supervisors: tuesdayAfternoon },
  { day: "Rabu", date: "2 Desember 2026", time: "07.30–08.30", subjects: [{ name: "Matematika" }], supervisors: wednesdayMorning },
  { day: "Rabu", date: "2 Desember 2026", time: "08.30–09.30", subjects: [{ name: "Perbankan Dasar", classes: "X AKL" }], supervisors: wednesdayMorning },
  { day: "Rabu", date: "2 Desember 2026", time: "09.30–10.00", subjects: [{ name: "Istirahat" }], supervisors: [], isBreak: true },
  { day: "Rabu", date: "2 Desember 2026", time: "10.00–11.00", subjects: [{ name: "PJOK" }, { name: "Dasar-dasar Akuntansi dan Keuangan Lembaga", classes: "X AKL" }], supervisors: wednesdayAfternoon },
  { day: "Kamis", date: "3 Desember 2026", time: "07.30–08.30", subjects: [{ name: "PAI" }], supervisors: thursdayMorning },
  { day: "Kamis", date: "3 Desember 2026", time: "08.30–09.30", subjects: [{ name: "Seni Budaya", classes: "X AKL & RPL" }, { name: "Dasar-dasar Rekayasa dan Pengembangan Perangkat Lunak", classes: "X RPL" }, { name: "Pemrograman Perangkat Lunak", classes: "XI–XII RPL" }], supervisors: thursdayMorning },
  { day: "Kamis", date: "3 Desember 2026", time: "09.30–10.00", subjects: [{ name: "Istirahat" }], supervisors: [], isBreak: true },
  { day: "Kamis", date: "3 Desember 2026", time: "10.00–11.00", subjects: [{ name: "Komputer Akuntansi", classes: "XI–XII AKL" }, { name: "Basis Data", classes: "XI–XII RPL" }, { name: "Informatika", classes: "X AKL & RPL" }], supervisors: thursdayAfternoon },
  { day: "Jumat", date: "4 Desember 2026", time: "07.30–08.30", subjects: [{ name: "Pendidikan Pancasila" }], supervisors: fridayMorning },
  { day: "Jumat", date: "4 Desember 2026", time: "08.30–09.30", subjects: [{ name: "Projek IPAS", classes: "X AKL & RPL" }, { name: "Praktikum Akuntansi Perusahaan Jasa dan Dagang", classes: "XI–XII AKL" }], supervisors: fridayMorning },
  { day: "Jumat", date: "4 Desember 2026", time: "09.30–10.00", subjects: [{ name: "Istirahat" }], supervisors: [], isBreak: true },
  { day: "Jumat", date: "4 Desember 2026", time: "10.00–11.00", subjects: [{ name: "Administrasi Pajak", classes: "XI–XII AKL" }, { name: "Pemrograman Web dan Perangkat Bergerak", classes: "XI–XII RPL" }], supervisors: fridayAfternoon },
  { day: "Sabtu", date: "5 Desember 2026", time: "07.30–08.30", subjects: [{ name: "Bahasa Inggris" }], supervisors: saturdayMorning },
  { day: "Sabtu", date: "5 Desember 2026", time: "08.30–09.30", subjects: [{ name: "Anti Korupsi", classes: "X AKL & RPL" }, { name: "Praktikum Akuntansi Lembaga/Instansi Pemerintah", classes: "XI–XII AKL" }], supervisors: saturdayMorning },
  { day: "Sabtu", date: "5 Desember 2026", time: "09.30–10.00", subjects: [{ name: "Istirahat" }], supervisors: [], isBreak: true },
  { day: "Sabtu", date: "5 Desember 2026", time: "10.00–11.00", subjects: [{ name: "Akuntansi Dasar", classes: "X AKL" }, { name: "Pemrograman Dasar", classes: "X RPL" }, { name: "Produk Kreatif", classes: "XI–XII" }], supervisors: saturdayAfternoon },
  { day: "Senin", date: "Remedial", time: "07.30–12.00", subjects: [{ name: "Remedial" }], supervisors: [] },
];

function getStudentGrade(classLabel: string): string | null {
  return classLabel.match(/XII|XI|X/i)?.[0]?.toUpperCase() ?? null;
}

function getStudentMajor(classLabel: string): string | null {
  return classLabel.match(/RPL|AKL/i)?.[0]?.toUpperCase() ?? null;
}

function isSubjectForStudent(subject: ScheduleSubject, classLabel: string): boolean {
  if (!subject.classes) return true;

  const grade = getStudentGrade(classLabel);
  const major = getStudentMajor(classLabel);
  if (!grade || !major) return true;

  const requiredGrades: string[] = subject.classes.match(/XII|XI|X/g) ?? [];
  const requiredMajors: string[] = subject.classes.match(/RPL|AKL/g) ?? [];
  const gradeMatches = requiredGrades.length === 0 || requiredGrades.includes(grade);
  const majorMatches = requiredMajors.length === 0 || requiredMajors.includes(major);

  return gradeMatches && majorMatches;
}

export function SchoolScheduleTable({ classLabel, schedule, canEdit = false }: { classLabel?: string; schedule?: SchoolScheduleData | null; canEdit?: boolean }) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const isStudentView = Boolean(classLabel);
  if (canEdit && isEditing && schedule) {
    return (
      <ScheduleInlineEditor
        schedule={schedule}
        onCancel={() => setIsEditing(false)}
        onSaved={() => {
          setIsEditing(false);
          setSavedMessage("Jadwal berhasil diperbarui. Perubahan sudah tampil untuk admin dan siswa.");
          router.refresh();
        }}
      />
    );
  }
  const visibleRows = (schedule?.rows ?? scheduleRows).flatMap((row) => {
    if (!isStudentView || row.isBreak) return [row];
    const subjects = row.subjects.filter((subject) =>
      isSubjectForStudent(subject, classLabel!)
    );
    return subjects.length > 0 ? [{ ...row, subjects }] : [];
  });

  const scheduleGroups = visibleRows.reduce<
    Array<{ day: string; date: string; rows: ScheduleRow[] }>
  >((groups, row) => {
    const group = groups.find((item) => item.day === row.day && item.date === row.date);
    if (group) group.rows.push(row);
    else groups.push({ day: row.day, date: row.date, rows: [row] });
    return groups;
  }, []);

  return (
    <section aria-labelledby="school-schedule-title" className="space-y-4">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle id="school-schedule-title" className="text-xl font-medium">Jadwal Ujian</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            {canEdit && schedule && (
              <Button type="button" size="sm" variant="outline" onClick={() => { setSavedMessage(null); setIsEditing(true); }}>
                <Pencil className="h-4 w-4" /> Edit jadwal
              </Button>
            )}
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">{schedule?.title ?? "ASAS Ganjil · 2026/2027"}</span>
          </div>
        </div>
        {savedMessage && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{savedMessage}</p>}
        <CardDescription>{schedule?.dateRange ?? "Jadwal dari 30 November sampai 5 Desember 2026"}</CardDescription>
        <p className="text-xs leading-5 text-slate-500">
          Pengawas ditampilkan sesuai ruang pada jadwal sekolah. Pastikan ruang ujianmu dari arahan pengawas.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {scheduleGroups.map((group) => (
          <Card key={group.day + "-" + group.date} className="overflow-hidden border-slate-200 shadow-none">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3">
              <div>
                <CardTitle className="text-base font-medium text-slate-900">{group.day}</CardTitle>
                <p className="mt-0.5 text-xs text-slate-500">{group.date}</p>
              </div>
              <span className="rounded-full bg-white px-2.5 py-1 text-xs text-slate-600">
                {group.rows.filter((row) => !row.isBreak).length} sesi
              </span>
            </div>

              <table className="w-full table-fixed border-collapse text-left text-sm">
                <thead className="bg-white text-xs font-medium text-slate-500">
                  <tr>
                    <th scope="col" className="w-[24%] whitespace-nowrap px-2 py-2.5 sm:px-3">Waktu</th>
                    <th scope="col" className="w-[32%] px-2 py-2.5 sm:px-3">{isStudentView ? "Mata pelajaran" : "Mata pelajaran / kelas"}</th>
                    <th scope="col" className="w-[44%] px-2 py-2.5 sm:px-3">Guru pengawas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {group.rows.map((row, index) => (
                    <tr key={row.time + "-" + index} className={row.isBreak ? "bg-slate-50 text-slate-500" : "bg-white"}>
                      <td className="whitespace-nowrap px-2 py-3 align-top tabular-nums text-[11px] text-slate-600 sm:px-3 sm:text-sm">{row.time}</td>
                      <td className="px-2 py-3 align-top sm:px-3">
                        <div className="space-y-2">
                          {row.subjects.map((subject) => (
                            <div key={subject.name} className="flex flex-col gap-0.5">
                              <span className={row.isBreak ? "italic" : "font-medium text-slate-800"}>{subject.name}</span>
                              {!isStudentView && subject.classes && <span className="text-xs text-slate-500">{subject.classes}</span>}
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="px-2 py-3 align-top sm:px-3">
                        {row.supervisors.length === 0 ? (
                          <span className="text-slate-400">—</span>
                        ) : (
                          <ul className="space-y-1.5">
                            {row.supervisors.map((supervisor) => (
                              <li key={supervisor.room} className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-1 text-[11px] leading-5 sm:gap-2 sm:text-xs">
                                <span className="text-slate-500">Ruang {supervisor.room}</span>
                                <span className="break-words text-slate-700">{supervisor.teacher}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
          </Card>
        ))}
      </div>
    </section>
  );
}
