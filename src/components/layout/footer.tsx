import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { SCHOOL_INFO } from "@/data/mock-data";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-700 text-white">
              <GraduationCap className="h-4 w-4" />
            </div>
            <span className="font-semibold text-slate-900">
              EduTest — {SCHOOL_INFO.shortName}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            {SCHOOL_INFO.address} · Telp: {SCHOOL_INFO.phone} · {SCHOOL_INFO.email}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-slate-500">
          <a href="#informasi-sekolah" className="hover:text-blue-700">
            Informasi Sekolah
          </a>
          <a href="#daftar-guru" className="hover:text-blue-700">
            Daftar Guru
          </a>
          <a href="#mata-pelajaran" className="hover:text-blue-700">
            Mata Pelajaran
          </a>
          <Link href="/login" className="font-medium text-blue-700 hover:underline">
            Portal Login
          </Link>
        </div>
      </div>
    </footer>
  );
}

