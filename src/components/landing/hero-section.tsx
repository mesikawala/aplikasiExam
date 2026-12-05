import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SCHOOL_INFO } from "@/data/mock-data";

const PORTAL_ROLES = [
  {
    role: "Admin",
    description: "Kelola data siswa, guru, kelas, jurusan, mapel, dan ujian.",
  },
  {
    role: "Guru",
    description: "Kelola mapel ampu, bank soal, jadwal ujian, dan hasil nilai.",
  },
  {
    role: "Siswa",
    description: "Akses jadwal ujian CBT, kerjakan soal online, dan lihat hasil.",
  },
  {
    role: "Pengunjung",
    description: "Telusuri profil sekolah, daftar guru, dan katalog mata pelajaran.",
  },
];

export function HeroSection() {
  return (
    <section
      id="beranda"
      className="border-b border-slate-200 bg-white py-14 sm:py-20"
    >
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center">
        <div className="space-y-6 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">
              Tahun Ajaran {SCHOOL_INFO.academicYear} · {SCHOOL_INFO.semester}
            </Badge>
            <Badge variant="outline">{SCHOOL_INFO.accreditation}</Badge>
          </div>

          <div className="space-y-4">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl lg:leading-[1.15]">
              Sistem Informasi Akademik &{" "}
              <span className="text-blue-700">Ujian Online (CBT)</span> Sekolah
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              {SCHOOL_INFO.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link href="/login">
                Masuk ke Portal EduTest
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <a href="#daftar-guru">Lihat Daftar Guru & Mapel</a>
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-100 max-w-lg">
            <div>
              <p className="text-2xl font-bold text-blue-700">864</p>
              <p className="text-xs text-slate-500">Siswa Terdaftar</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-blue-700">48</p>
              <p className="text-xs text-slate-500">Guru Pengampu</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-blue-700">24</p>
              <p className="text-xs text-slate-500">Kelas Aktif</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <Card className="border-blue-200 bg-slate-50">
            <CardContent className="p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                    Arsitektur Akses Berbasis Role
                  </p>
                  <h2 className="text-lg font-semibold text-slate-900 mt-1">
                    {SCHOOL_INFO.name}
                  </h2>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                  <ShieldCheck className="h-5 w-5" />
                </div>
              </div>

              <div className="space-y-3">
                {PORTAL_ROLES.map((item) => (
                  <div
                    key={item.role}
                    className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-3.5"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {item.role}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between rounded-lg bg-blue-50 border border-blue-100 px-3.5 py-2.5 text-xs text-blue-800">
                <span className="flex items-center gap-1.5 font-medium">
                  <Users className="h-3.5 w-3.5" />
                  Tahap 1: Fondasi & Portal Role
                </span>
                <span className="flex items-center gap-1 font-semibold">
                  <BookOpen className="h-3.5 w-3.5" />
                  PWA-Ready
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}

