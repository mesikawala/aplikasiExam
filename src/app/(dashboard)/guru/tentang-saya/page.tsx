import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ProfilePhotoControl } from "@/components/dashboard/profile-photo-control";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export const metadata = { title: "Tentang Saya" };

async function TeacherProfileContent() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "TEACHER") redirect("/unauthorized");

  if (!isDatabaseConfigured()) {
    return <ProfileMessage>Data guru belum dapat dimuat karena database belum dikonfigurasi.</ProfileMessage>;
  }

  let teacher;
  try {
    teacher = await prisma.teacher.findUnique({
      where: { userId: session.id },
      select: {
        fullName: true,
        nuptk: true,
        phone: true,
        bio: true,
        user: { select: { email: true, avatarUrl: true, updatedAt: true } },
        subjects: { select: { subject: { select: { name: true } } } },
        homeroomClasses: { select: { name: true }, orderBy: { gradeLevel: "asc" } },
      },
    });
  } catch (error) {
    console.error("[TeacherProfile] Gagal memuat profil guru:", error);
    return <ProfileMessage>Data profil belum dapat dimuat. Coba buka kembali beberapa saat lagi.</ProfileMessage>;
  }

  if (!teacher) {
    return <ProfileMessage>Data guru untuk akun ini belum ditemukan. Hubungi admin sekolah.</ProfileMessage>;
  }

  const subjects = teacher.subjects.map(({ subject }) => subject.name);
  const homerooms = teacher.homeroomClasses.map(({ name }) => name);
  const displayName = teacher.fullName?.trim() || session.fullName;
  const generatedEmail = teacher.nuptk
    ? `guru.${teacher.nuptk.toLowerCase().replace(/[^a-z0-9]/g, "")}@edutest.sch.id`
    : null;
  const displayEmail = teacher.user?.email && teacher.user.email !== generatedEmail
    ? teacher.user.email
    : "Belum diisi";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-[#174a78]">Akun guru</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">Tentang Saya</h1>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 pb-4">
          <ProfilePhotoControl
            fullName={displayName}
            avatarUrl={teacher.user?.avatarUrl
              ? `/api/profile/avatar?v=${teacher.user.updatedAt.getTime()}`
              : null}
            initials={initials || "?"}
          />
          <div>
            <h2 className="font-semibold text-slate-950">Data guru</h2>
            <p className="mt-1 text-sm text-slate-500">Hubungi admin sekolah jika ada data yang perlu diperbarui.</p>
          </div>
        </div>

        <dl className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          <ProfileField label="Nama lengkap" value={displayName} />
          <ProfileField label="NUPTK" value={teacher.nuptk || "Belum diisi"} />
          <ProfileField label="Email akun" value={displayEmail} />
          <ProfileField label="Nomor telepon" value={teacher.phone || "Belum diisi"} />
          <ProfileField label="Mata pelajaran" value={subjects.length ? subjects.join(", ") : "Belum ditentukan"} />
          <ProfileField label="Wali kelas" value={homerooms.length ? homerooms.join(", ") : "Belum ditentukan"} />
          {teacher.bio && <ProfileField label="Tentang guru" value={teacher.bio} />}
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

export default function TeacherProfilePage() {
  return (
    <Suspense fallback={<div className="py-10 text-sm text-slate-500">Memuat profil guru…</div>}>
      <TeacherProfileContent />
    </Suspense>
  );
}
