"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROLE_LABEL } from "@/config/navigation";
import { DEMO_ACCOUNTS } from "@/data/mock-data";
import { loginSchema } from "@/lib/validations/auth";

export function LoginForm() {
  const router = useRouter();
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

  const handleDemoFill = (email: string, demoPassword: string) => {
    setIdentifier(email);
    setPassword(demoPassword);
    setFieldErrors({});
    setServerError(null);
  };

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

      router.push(targetPath);
      router.refresh();
    } catch {
      setServerError("Terjadi gangguan jaringan. Silakan coba kembali.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md space-y-5">
      <Card className="border-slate-200 bg-white">
        <CardHeader className="space-y-2 pb-4">
          <div className="flex items-center justify-between">
            <Badge variant="secondary" className="gap-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              Portal Autentikasi
            </Badge>
            <span className="text-xs text-slate-400">Tahap 1</span>
          </div>
          <CardTitle className="text-xl">Masuk ke EduTest</CardTitle>
          <CardDescription>
            Gunakan akun Admin, Guru, atau Siswa untuk mengakses dashboard sesuai hak akses Anda.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {serverError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="identifier">Email atau Username</Label>
              <Input
                id="identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                placeholder="Contoh: admin@edutest.sch.id"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (fieldErrors.identifier) {
                    setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.identifier)}
              />
              {fieldErrors.identifier && (
                <p className="text-xs font-medium text-red-600">
                  {fieldErrors.identifier}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Kata Sandi</Label>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    }
                  }}
                  className="pr-10"
                  aria-invalid={Boolean(fieldErrors.password)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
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
                <p className="text-xs font-medium text-red-600">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Memverifikasi...
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  Masuk Sekarang
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-blue-200 bg-blue-50/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-blue-900">
            Akun Demo Tahap 1 (Isi Otomatis)
          </CardTitle>
          <CardDescription className="text-xs text-blue-800/80">
            Klik salah satu peran di bawah untuk mencoba autentikasi dan dashboard berbasis role. Kata sandi semua akun demo:{" "}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-blue-900 border border-blue-200">
              EduTest123!
            </code>
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.user.id}
              type="button"
              onClick={() =>
                handleDemoFill(account.user.email, account.demoPasswordHint)
              }
              className="flex flex-col items-start rounded-lg border border-blue-200 bg-white px-3 py-2 text-left transition-colors hover:border-blue-500 hover:bg-blue-50 cursor-pointer"
            >
              <span className="text-xs font-semibold text-blue-800">
                {ROLE_LABEL[account.user.role]}
              </span>
              <span className="mt-0.5 truncate w-full text-[11px] text-slate-500">
                {account.user.username}
              </span>
            </button>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

