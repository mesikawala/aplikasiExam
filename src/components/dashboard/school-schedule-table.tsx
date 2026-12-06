import { Card, CardDescription, CardTitle } from "@/components/ui/card";

interface ScheduleSubject {
  name: string;
  classes?: string;
}

interface ScheduleRow {
  day: string;
  date: string;
  time: string;
  subjects: ScheduleSubject[];
  isBreak?: boolean;
}

const scheduleRows: ScheduleRow[] = [
  { day: "Senin", date: "30 November 2026", time: "07.30–08.30", subjects: [{ name: "Bahasa Indonesia" }] },
  { day: "Senin", date: "30 November 2026", time: "08.30–09.30", subjects: [{ name: "Spreadsheet", classes: "X AKL" }, { name: "Akuntansi Keuangan", classes: "XI–XII AKL" }] },
  { day: "Senin", date: "30 November 2026", time: "09.30–10.00", subjects: [{ name: "Istirahat" }], isBreak: true },
  { day: "Senin", date: "30 November 2026", time: "10.00–11.00", subjects: [{ name: "Etika Profesi", classes: "X AKL" }, { name: "K3LH", classes: "X RPL" }, { name: "Tajwid", classes: "XI–XII" }] },
  { day: "Selasa", date: "1 Desember 2026", time: "07.30–08.30", subjects: [{ name: "ASWAJA" }] },
  { day: "Selasa", date: "1 Desember 2026", time: "08.30–09.30", subjects: [{ name: "Pemrograman Perangkat Bergerak", classes: "RPL" }] },
  { day: "Selasa", date: "1 Desember 2026", time: "09.30–10.00", subjects: [{ name: "Istirahat" }], isBreak: true },
  { day: "Selasa", date: "1 Desember 2026", time: "10.00–11.00", subjects: [{ name: "Bahasa Lampung", classes: "XI–XII" }, { name: "Sejarah Indonesia", classes: "X AKL & RPL" }] },
  { day: "Rabu", date: "2 Desember 2026", time: "07.30–08.30", subjects: [{ name: "Matematika" }] },
  { day: "Rabu", date: "2 Desember 2026", time: "08.30–09.30", subjects: [{ name: "Perbankan Dasar", classes: "X AKL" }] },
  { day: "Rabu", date: "2 Desember 2026", time: "09.30–10.00", subjects: [{ name: "Istirahat" }], isBreak: true },
  { day: "Rabu", date: "2 Desember 2026", time: "10.00–11.00", subjects: [{ name: "PJOK" }, { name: "Dasar-dasar Akuntansi dan Keuangan Lembaga", classes: "X AKL" }] },
  { day: "Kamis", date: "3 Desember 2026", time: "07.30–08.30", subjects: [{ name: "PAI" }] },
  { day: "Kamis", date: "3 Desember 2026", time: "08.30–09.30", subjects: [{ name: "Seni Budaya", classes: "X AKL & RPL" }, { name: "Dasar-dasar Rekayasa dan Pengembangan Perangkat Lunak", classes: "X RPL" }, { name: "Pemrograman Perangkat Lunak", classes: "XI–XII RPL" }] },
  { day: "Kamis", date: "3 Desember 2026", time: "09.30–10.00", subjects: [{ name: "Istirahat" }], isBreak: true },
  { day: "Kamis", date: "3 Desember 2026", time: "10.00–11.00", subjects: [{ name: "Komputer Akuntansi", classes: "XI–XII AKL" }, { name: "Basis Data", classes: "XI–XII RPL" }, { name: "Informatika", classes: "X AKL & RPL" }] },
  { day: "Jumat", date: "4 Desember 2026", time: "07.30–08.30", subjects: [{ name: "Pendidikan Pancasila" }] },
  { day: "Jumat", date: "4 Desember 2026", time: "08.30–09.30", subjects: [{ name: "Projek IPAS", classes: "X AKL & RPL" }, { name: "Praktikum Akuntansi Perusahaan Jasa dan Dagang", classes: "XI–XII AKL" }] },
  { day: "Jumat", date: "4 Desember 2026", time: "09.30–10.00", subjects: [{ name: "Istirahat" }], isBreak: true },
  { day: "Jumat", date: "4 Desember 2026", time: "10.00–11.00", subjects: [{ name: "Administrasi Pajak", classes: "XI–XII AKL" }, { name: "Pemrograman Web dan Perangkat Bergerak", classes: "XI–XII RPL" }] },
  { day: "Sabtu", date: "5 Desember 2026", time: "07.30–08.30", subjects: [{ name: "Bahasa Inggris" }] },
  { day: "Sabtu", date: "5 Desember 2026", time: "08.30–09.30", subjects: [{ name: "Anti Korupsi", classes: "X AKL & RPL" }, { name: "Praktikum Akuntansi Lembaga/Instansi Pemerintah", classes: "XI–XII AKL" }] },
  { day: "Sabtu", date: "5 Desember 2026", time: "09.30–10.00", subjects: [{ name: "Istirahat" }], isBreak: true },
  { day: "Sabtu", date: "5 Desember 2026", time: "10.00–11.00", subjects: [{ name: "Akuntansi Dasar", classes: "X AKL" }, { name: "Pemrograman Dasar", classes: "X RPL" }, { name: "Produk Kreatif", classes: "XI–XII" }] },
  { day: "Senin", date: "Remedial", time: "07.30–12.00", subjects: [{ name: "Remedial" }] },
];

export function SchoolScheduleTable() {
  const scheduleGroups = scheduleRows.reduce<
    Array<{ day: string; date: string; rows: ScheduleRow[] }>
  >((groups, row) => {
    const group = groups.find(
      (item) => item.day === row.day && item.date === row.date
    );

    if (group) {
      group.rows.push(row);
    } else {
      groups.push({ day: row.day, date: row.date, rows: [row] });
    }

    return groups;
  }, []);

  return (
    <section aria-labelledby="school-schedule-title" className="space-y-4">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle id="school-schedule-title" className="text-xl font-medium">
            Jadwal Pelajaran
          </CardTitle>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            ASAS Ganjil · 2026/2027
          </span>
        </div>
        <CardDescription>
          Jadwal dari 30 November sampai 5 Desember 2026
        </CardDescription>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {scheduleGroups.map((group) => (
          <Card
            key={group.day + "-" + group.date}
            className="overflow-hidden border-slate-200 shadow-none"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3">
              <div>
                <CardTitle className="text-base font-medium text-slate-900">
                  {group.day}
                </CardTitle>
                <p className="mt-0.5 text-xs text-slate-500">{group.date}</p>
              </div>
              <span className="rounded-full bg-white px-2.5 py-1 text-xs text-slate-600">
                {group.rows.filter((row) => !row.isBreak).length} sesi
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] border-collapse text-left text-sm">
                <thead className="bg-white text-xs font-medium text-slate-500">
                  <tr>
                    <th scope="col" className="whitespace-nowrap px-4 py-2.5">
                      Waktu
                    </th>
                    <th scope="col" className="px-4 py-2.5">
                      Mata pelajaran / kelas
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {group.rows.map((row, index) => (
                    <tr
                      key={row.time + "-" + index}
                      className={row.isBreak ? "bg-slate-50 text-slate-500" : "bg-white"}
                    >
                      <td className="whitespace-nowrap px-4 py-3 align-top tabular-nums text-slate-600">
                        {row.time}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="space-y-2">
                          {row.subjects.map((subject) => (
                            <div
                              key={subject.name}
                              className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3"
                            >
                              <span className={row.isBreak ? "italic" : "font-medium text-slate-800"}>
                                {subject.name}
                              </span>
                              <span className="text-right text-xs leading-5 text-slate-500">
                                {subject.classes ?? "—"}
                              </span>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}