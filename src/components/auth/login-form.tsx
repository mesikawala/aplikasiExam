"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { LoginIllustration } from "@/components/auth/login-illustration";
import { loginSchema } from "@/lib/validations/auth";

export function LoginForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    identifier?: string;
    password?: string;
  }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setServerError(null);

    const parsed = loginSchema.safeParse({ identifier, password });
    if (!parsed.success) {
      const nextErrors: { identifier?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "identifier" && !nextErrors.identifier) {
          nextErrors.identifier = issue.message;
        }
        if (key === "password" && !nextErrors.password) {
          nextErrors.password = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setServerError(data.message || "Gagal masuk ke portal.");
        setIsSubmitting(false);
        return;
      }

      const targetPath =
        callbackUrl && callbackUrl.startsWith("/")
          ? callbackUrl
          : data.redirectTo || "/dashboard";

      window.location.assign(targetPath);
    } catch {
      setServerError("Terjadi gangguan jaringan. Silakan coba kembali.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative w-full max-w-[920px] overflow-hidden rounded-[28px] border border-[#245e92] bg-[#174a78] shadow-2xl">
      <div className="grid min-h-[540px] lg:grid-cols-12">
        {/* Panel Kiri: Putih dengan Ilustrasi Robot Animasi & Wavy Divider */}
        <div className="relative flex flex-col items-center justify-center bg-white px-7 py-8 sm:px-9 lg:col-span-5 lg:pr-14">
          {/* Wavy Divider SVG (Desktop) */}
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

          {/* Ilustrasi CBT Hidup */}
          <div className="relative z-10 flex flex-col items-center justify-center">
            <LoginIllustration />
          </div>
        </div>

        {/* Panel Kanan: Biru Tua dengan Form Pill Minimalis */}
        <div className="relative flex flex-col justify-center bg-[#174a78] px-7 py-8 text-white sm:px-10 lg:col-span-7 lg:py-9">
          <div className="mx-auto w-full max-w-[330px] py-4">
            <div className="mb-6">
              <h1 className="text-3xl font-semibold tracking-tight text-white">
                Login
              </h1>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {serverError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-2xl border border-red-300/40 bg-red-950/60 px-3.5 py-2.5 text-xs text-red-100"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
                  <span>{serverError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="identifier"
                  className="block pl-2 text-xs font-medium text-[#d7e5f0]"
                >
                  Nama
                </label>
                <input
                  id="identifier"
                  name="identifier"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  placeholder="Masukkan nama"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (fieldErrors.identifier) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        identifier: undefined,
                      }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.identifier)}
                  className="h-11 w-full rounded-full border border-[#2c679c] bg-[#0f3456] px-4 text-sm text-white placeholder:text-[#7ca2c4] focus:border-[#6da8dc] focus:outline-none focus:ring-2 focus:ring-[#6da8dc]/40"
                />
                {fieldErrors.identifier && (
                  <p className="pl-2 text-xs text-amber-200">
                    {fieldErrors.identifier}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="password"
                  className="block pl-2 text-xs font-medium text-[#d7e5f0]"
                >
                  Token
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    autoCapitalize="none"
                    autoCorrect="off"
                    placeholder="Masukkan token"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          password: undefined,
                        }));
                      }
                    }}
                    aria-invalid={Boolean(fieldErrors.password)}
                    className="h-11 w-full rounded-full border border-[#2c679c] bg-[#0f3456] pl-4 pr-11 text-sm text-white placeholder:text-[#7ca2c4] focus:border-[#6da8dc] focus:outline-none focus:ring-2 focus:ring-[#6da8dc]/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#8eb1d1] hover:text-white cursor-pointer"
                    aria-label={
                      showPassword ? "Sembunyikan token" : "Tampilkan token"
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="pl-2 text-xs text-amber-200">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#4f8fc9] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#5e9dd5] focus:outline-none focus:ring-2 focus:ring-white/60 disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Memverifikasi...
                  </>
                ) : (
                  "Masuk ke Portal EduTest"
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
