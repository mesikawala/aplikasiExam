import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ProfilePhotoControl } from "@/components/dashboard/profile-photo-control";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export const metadata = { title: "Profil Saya" };

async function AdminProfileContent() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "ADMIN") redirect("/unauthorized");

  let profile: {
    fullName: string;
    email: string;
    username: string;
    avatarUrl: string | null;
    position: string;
    nip: string;
    phone: string;
  } = {
    fullName: session.fullName,
    email: session.email,
    username: session.username,
    avatarUrl: null,
    position: session.identifierValue || "Administrator",
    nip: "",
    phone: "",
  };

  if (isDatabaseConfigured()) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: session.id, role: "ADMIN" },
        select: {
          fullName: true,
          email: true,
          username: true,
          avatarUrl: true,
          updatedAt: true,
          admin: { select: { position: true, nip: true, phone: true } },
        },
      });

      if (user) {
        profile = {
          fullName: user.fullName,
          email: user.email,
          username: user.username,
          avatarUrl: user.avatarUrl
            ? `/api/profile/avatar?v=${user.updatedAt.getTime()}`
            : null,
          position: user.admin?.position || "Administrator",
          nip: user.admin?.nip || "",
          phone: user.admin?.phone || "",
        };
      }
    } catch (error) {
      console.error("[AdminProfile] Gagal memuat profil admin:", error);
      return <ProfileMessage>Data profil belum dapat dimuat. Coba buka kembali beberapa saat lagi.</ProfileMessage>;
    }
  }

  const initials = profile.fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-[#174a78]">Akun admin</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">Profil Saya</h1>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 pb-4">
          <ProfilePhotoControl
            fullName={profile.fullName}
            avatarUrl={profile.avatarUrl}
            initials={initials || "?"}
          />
          <div>
            <h2 className="font-semibold text-slate-950">Data admin</h2>
            <p className="mt-1 text-sm text-slate-500">Informasi akun administrator.</p>
          </div>
          <span className="ml-auto rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">Hanya dapat dilihat</span>
        </div>

        <dl className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          <ProfileField label="Nama lengkap" value={profile.fullName} />
          <ProfileField label="Jabatan" value={profile.position} />
          <ProfileField label="Email akun" value={profile.email || "Belum diisi"} />
          <ProfileField label="Username" value={profile.username || "Belum diisi"} />
          <ProfileField label="NIP" value={profile.nip || "Belum diisi"} />
          <ProfileField label="Nomor telepon" value={profile.phone || "Belum diisi"} />
        </dl>
      </section>
    </div>
  );
}

function ProfileField({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-slate-900">{value}</dd>
    </div>
  );
}

function ProfileMessage({ children }: { children: string }) {
  return <div role="status" className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-sm text-slate-600">{children}</div>;
}

export default function AdminProfilePage() {
  return (
    <Suspense fallback={<div className="py-10 text-sm text-slate-500">Memuat profil admin…</div>}>
      <AdminProfileContent />
    </Suspense>
  );
}
