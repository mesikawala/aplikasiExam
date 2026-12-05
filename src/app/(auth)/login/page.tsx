import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { SCHOOL_INFO } from "@/data/mock-data";

export const metadata = {
  title: "Masuk Portal",
};

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700 text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-bold text-slate-900 leading-none">
                EduTest
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5">
                {SCHOOL_INFO.shortName}
              </span>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Beranda
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <Suspense
          fallback={
            <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Memuat formulir login...
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </main>
    </div>
  );
}

