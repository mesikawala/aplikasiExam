import { Building2, CalendarCheck, Laptop, MapPin, Phone, Mail } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { SCHOOL_INFO } from "@/data/mock-data";

const HIGHLIGHT_ICONS = [Building2, CalendarCheck, Laptop];

export function SchoolInfoSection() {
  return (
    <section
      id="informasi-sekolah"
      className="border-b border-slate-200 bg-slate-50 py-14 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Informasi Sekolah
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Profil Akademik {SCHOOL_INFO.shortName}
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
              {SCHOOL_INFO.tagline}. Seluruh informasi publik sekolah tersedia
              untuk siswa, orang tua, dan pengunjung tanpa perlu login.
            </p>
          </div>

          <div className="flex flex-col gap-1.5 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
            <span className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-blue-700" />
              {SCHOOL_INFO.address}
            </span>
            <span className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-blue-700" />
              {SCHOOL_INFO.phone}
            </span>
            <span className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-blue-700" />
              {SCHOOL_INFO.email}
            </span>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {SCHOOL_INFO.highlights.map((item, idx) => {
            const Icon = HIGHLIGHT_ICONS[idx % HIGHLIGHT_ICONS.length];
            return (
              <Card key={item.title} className="border-slate-200 bg-white">
                <CardContent className="p-6 space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700 border border-blue-100">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

