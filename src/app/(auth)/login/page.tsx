import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { LoginIllustration } from "@/components/auth/login-illustration";
import { BrandCredit } from "@/components/layout/brand-credit";
import { ROLE_HOME_PATH } from "@/config/navigation";
import { getCurrentSession } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Masuk Portal",
};

async function LoginContent() {
  const session = await getCurrentSession();
  if (session) redirect(ROLE_HOME_PATH[session.role]);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#123c63] px-4 py-8 sm:px-6">
      {/* Latar belakang geometris EduTest */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#174a78]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-20 h-96 w-96 rounded-full bg-[#0f3254]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/4 top-12 h-24 w-24 rounded-full bg-[#1b558a]/60"
      />

      <div className="relative z-10 flex w-full flex-col items-center gap-4">
        <main className="flex w-full items-center justify-center">
        <div className="relative w-full max-w-[920px] overflow-hidden rounded-[28px] border border-[#245e92] bg-[#174a78] shadow-2xl">
          <div className="grid min-h-[540px] lg:grid-cols-12">
            <div className="relative flex flex-col items-center justify-center bg-white px-7 py-8 sm:px-9 lg:col-span-5 lg:pr-14">
              <svg
                viewBox="0 0 120 600"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute -right-px top-0 hidden h-full w-16 lg:block"
              >
                <path
                  d="M120 0H28C8 92 78 190 76 300C74 410 4 505 32 600H120V0Z"
                  fill="#174a78"
                />
              </svg>

              <div className="relative z-10 flex flex-col items-center justify-center">
                <LoginIllustration />
              </div>
            </div>

            <div className="relative flex flex-col justify-center bg-[#174a78] px-7 py-8 text-white sm:px-10 lg:col-span-7 lg:py-9">
              <div className="mx-auto w-full max-w-[330px] py-4">
                <div className="mb-6">
                  <h1 className="text-3xl font-semibold tracking-tight text-white">
                    Login
                  </h1>
                </div>
                <LoginForm />
              </div>
            </div>
          </div>
        </div>
        </main>
        <BrandCredit className="text-white/60" />
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#123c63] text-sm text-white">
          Memuat halaman login...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
