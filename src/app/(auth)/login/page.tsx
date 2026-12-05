import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";

export const metadata = {
  title: "Masuk Portal",
};

export default function LoginPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#123c63] px-4 py-8 sm:px-6">
      {/* Latar belakang geometris datar khas warna tema biru EduTest (tanpa gradasi) */}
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

      <main className="relative z-10 flex w-full items-center justify-center">
        <Suspense
          fallback={
            <div className="w-full max-w-[920px] rounded-[28px] border border-[#245e92] bg-[#174a78] p-12 text-center text-sm text-[#d7e5f0]">
              Memuat formulir login EduTest...
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </main>
    </div>
  );
}
