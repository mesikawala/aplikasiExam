"use client";

import { useState } from "react";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { loginSchema } from "@/lib/validations/auth";

export function LoginForm() {
  const [identifier, setIdentifier] = useState("");
  const [nisn, setNisn] = useState("");
  const [password, setPassword] = useState("");
  const [showNisn, setShowNisn] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    identifier?: string;
    nisn?: string;
    password?: string;
  }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setServerError(null);

    const accountType = "AUTO";
    const parsed = loginSchema.safeParse({ accountType, identifier, nisn, password });
    if (!parsed.success) {
      const nextErrors: {
        identifier?: string;
        nisn?: string;
        password?: string;
      } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "identifier" && !nextErrors.identifier) {
          nextErrors.identifier = issue.message;
        }
        if (key === "nisn" && !nextErrors.nisn) {
          nextErrors.nisn = issue.message;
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

      const callbackUrl = new URL(window.location.href).searchParams.get(
        "callbackUrl"
      );
      const targetPath =
        callbackUrl &&
        callbackUrl.startsWith("/") &&
        !callbackUrl.startsWith("//")
          ? callbackUrl
          : data.redirectTo || "/dashboard";

      window.location.assign(targetPath);
    } catch {
      setServerError("Terjadi gangguan jaringan. Silakan coba kembali.");
      setIsSubmitting(false);
    }
  };

  return (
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
          htmlFor="nisn"
          className="block pl-2 text-xs font-medium text-[#d7e5f0]"
        >
          NISN
        </label>
        <div className="relative">
          <input
            id="nisn"
            name="nisn"
            type={showNisn ? "text" : "password"}
            inputMode="text"
            autoComplete="off"
            placeholder="Masukkan NISN"
            value={nisn}
            onChange={(e) => {
              setNisn(e.target.value);
              if (fieldErrors.nisn) {
                setFieldErrors((prev) => ({ ...prev, nisn: undefined }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.nisn)}
            className="h-11 w-full rounded-full border border-[#2c679c] bg-[#0f3456] pl-4 pr-11 text-sm text-white placeholder:text-[#7ca2c4] focus:border-[#6da8dc] focus:outline-none focus:ring-2 focus:ring-[#6da8dc]/40"
          />
          <button
            type="button"
            onClick={() => setShowNisn((prev) => !prev)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#8eb1d1] hover:text-white cursor-pointer"
            aria-label={showNisn ? "Sembunyikan NISN" : "Tampilkan NISN"}
          >
            {showNisn ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {fieldErrors.nisn && (
          <p className="pl-2 text-xs text-amber-200">{fieldErrors.nisn}</p>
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
            aria-label={showPassword ? "Sembunyikan token" : "Tampilkan token"}
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
        {fieldErrors.password && (
          <p className="pl-2 text-xs text-amber-200">{fieldErrors.password}</p>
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
  );
}
