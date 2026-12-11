import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ProfilePhotoControl } from "@/components/dashboard/profile-photo-control";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export const metadata = { title: "Profil Siswa" };

async function StudentProfileContent() {
  const user = await getCurrentSession();
  if (!user) redirect("/login");
  if (user.role !== "STUDENT") redirect("/unauthorized");

  if (!isDatabaseConfigured()) {
    return <ProfileUnavailable message="Data profil belum dapat dimuat karena database belum dikonfigurasi." />;
  }

  let student;
  try {
    student = await prisma.student.findUnique({
      where: { userId: user.id },
      select: {
        user: { select: { avatarUrl: true, updatedAt: true } },
        nis: true,
        nisn: true,
        seatNumber: true,
        phone: true,
        major: { select: { name: true, code: true } },
        class: {
          select: {
            name: true,
            major: { select: { name: true, code: true } },
            academicYear: { select: { name: true } },
          },
        },
      },
    });
  } catch (error) {
    console.error("[StudentProfile] Gagal memuat profil siswa:", error);
    return <ProfileUnavailable message="Data profil belum dapat dimuat. Coba buka kembali beberapa saat lagi." />;
  }

  if (!student) {
    return <ProfileUnavailable message="Data siswa untuk akun ini belum ditemukan. Hubungi admin sekolah." />;
  }

  const majorName = student.major?.name ?? student.class.major?.name ?? "Belum ditentukan";
  const participantNumber = student.seatNumber?.trim() || student.nis;
  const initials = user.fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-[#174a78]">Akun siswa</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">Profil Saya</h1>
        <p className="mt-2 text-sm text-slate-600">Periksa data identitas siswa yang tercatat.</p>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center gap-3">
              <ProfilePhotoControl
                fullName={user.fullName}
                avatarUrl={student.user.avatarUrl
                  ? `/api/profile/avatar?v=${student.user.updatedAt.getTime()}`
                  : null}
                initials={initials || "?"}
              />
              <div>
                <h2 className="font-semibold text-slate-950">Data siswa</h2>
                <p className="mt-1 text-sm text-slate-500">Data ini dikelola oleh admin sekolah.</p>
              </div>
            </div>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">Hanya dapat dilihat</span>
        </div>

        <dl className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          <ProfileField label="Nama lengkap" value={user.fullName} />
          <ProfileField label="NISN" value={student.nisn || "Belum diisi"} />
          <ProfileField label="NIS" value={student.nis} />
          <ProfileField label="Nomor peserta / bangku" value={participantNumber} />
          <ProfileField label="Kelas" value={student.class.name} />
          <ProfileField label="Jurusan" value={majorName} />
          <ProfileField label="Tahun ajaran" value={student.class.academicYear.name} />
          <ProfileField label="Nomor telepon" value={student.phone || "Belum diisi"} />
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

function ProfileUnavailable({ message }: { message: string }) {
  return <div role="status" className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-sm text-slate-600">{message}</div>;
}

export default function StudentProfilePage() {
  return (
    <Suspense fallback={<div className="py-10 text-sm text-slate-500">Memuat profil siswa…</div>}>
      <StudentProfileContent />
    </Suspense>
  );
}
