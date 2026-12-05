import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "Akses Ditolak",
};

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-md border-slate-200 bg-white text-center">
        <CardHeader className="items-center space-y-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 border border-red-200">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl">Akses Tidak Diizinkan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-sm text-slate-600">
            Peran akun Anda tidak memiliki izin untuk membuka halaman ini.
            Silakan kembali ke dashboard sesuai role Anda atau masuk menggunakan akun lain.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button asChild>
              <Link href="/dashboard">Ke Dashboard Saya</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/login">Ke Halaman Login</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

