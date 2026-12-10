import Image from "next/image";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CURRENT_SEMESTER_LABEL } from "@/config/academic-period";
import { getCurrentSession } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export const metadata = { title: "Profil Siswa" };

function StudentCard({
  fullName,
  participantNumber,
  nisn,
  className,
  majorName,
  majorCode,
  academicYear,
}: {
  fullName: string;
  participantNumber: string;
  nisn: string;
  className: string;
  majorName: string;
  majorCode: string;
  academicYear: string;
}) {
  const semester = CURRENT_SEMESTER_LABEL.replace(/^semester\s*/i, "").toUpperCase();
  const isAkl = majorCode.toUpperCase() === "AKL" || majorName.toUpperCase().includes("AKL");
  const palette = isAkl
    ? { base: "#2373F4", side: "#578EF5", bright: "#65D0F4", text: "#03001C", muted: "#081c48" }
    : { base: "#03001C", side: "#0E46A3", bright: "#7692FF", text: "#ffffff", muted: "#d8ddf5" };

  return (
    <section
      aria-label="Pratinjau kartu peserta ujian"
      style={{ backgroundColor: palette.base, color: palette.text }}
      className="relative mx-auto aspect-[1.72] min-h-[220px] w-full max-w-4xl overflow-hidden rounded-xl border border-slate-300 shadow-sm sm:rounded-2xl"
    >
      <div aria-hidden="true" style={{ backgroundColor: palette.side }} className="absolute inset-y-0 right-0 w-[37%] rounded-l-[45%]" />
      <div
        aria-hidden="true"
        style={{ backgroundColor: palette.bright, borderColor: palette.base }}
        className="absolute right-[5%] top-1/2 flex size-[clamp(6.75rem,27vw,13rem)] -translate-y-1/2 items-center justify-center rounded-full border-[5px] shadow-sm sm:border-[7px]"
      >
        <Image src="/identity/school-logo.png" alt="Logo SMKS Ma’arif 1 Padang Ratu" width={180} height={180} className="size-[72%] object-contain" />
      </div>

      <div className="relative z-10 flex h-full w-[67%] flex-col justify-between p-3 sm:p-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Image src="/identity/school-logo.png" alt="Logo SMKS Ma’arif 1 Padang Ratu" width={44} height={44} className="size-7 shrink-0 object-contain sm:size-10" />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[8px] font-semibold uppercase sm:text-[10px]" style={{ color: palette.muted }}>SMKS Ma’arif 1 Padang Ratu</p>
            <p className="mt-0.5 truncate text-[7px] sm:text-[9px]" style={{ color: palette.muted }}>Kabupaten Lampung Tengah</p>
          </div>
        </div>

        <div className="min-w-0 py-2">
          <h2 className="break-words text-base font-semibold leading-tight sm:text-2xl">{fullName}</h2>
          <p className="mt-1 text-[9px] font-medium uppercase tracking-wide sm:text-xs" style={{ color: palette.bright === "#65D0F4" ? palette.text : palette.bright }}>
            Kartu peserta ASAS {semester}
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-[9px] sm:mt-4 sm:gap-x-5 sm:gap-y-3 sm:text-xs">
            <div>
              <dt style={{ color: palette.muted }}>Nomor peserta</dt>
              <dd className="mt-0.5 font-semibold tabular-nums">{participantNumber}</dd>
            </div>
            <div>
              <dt style={{ color: palette.muted }}>NISN</dt>
              <dd className="mt-0.5 font-semibold tabular-nums">{nisn || "—"}</dd>
            </div>
            <div>
              <dt style={{ color: palette.muted }}>Kelas</dt>
              <dd className="mt-0.5 font-semibold">{className}</dd>
            </div>
            <div>
              <dt style={{ color: palette.muted }}>Jurusan</dt>
              <dd className="mt-0.5 truncate font-semibold">{majorName}</dd>
            </div>
          </dl>
        </div>

        <p className="text-[8px] font-medium sm:text-[10px]" style={{ color: palette.muted }}>Tahun pelajaran {academicYear}</p>
      </div>
    </section>
  );
}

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
  const majorCode = student.major?.code ?? student.class.major?.code ?? "";
  const participantNumber = student.seatNumber?.trim() || student.nis;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-[#174a78]">Akun siswa</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">Profil Saya</h1>
        <p className="mt-2 text-sm text-slate-600">Periksa data identitas dan kartu peserta ujianmu.</p>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2 className="font-semibold text-slate-950">Data siswa</h2>
            <p className="mt-1 text-sm text-slate-500">Data ini dikelola oleh admin sekolah.</p>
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

      <section className="space-y-3">
        <div>
          <h2 className="font-semibold text-slate-950">Kartu peserta ujian</h2>
          <p className="mt-1 text-sm text-slate-500">Pratinjau kartu berdasarkan data siswa yang terdaftar.</p>
        </div>
        <StudentCard
          fullName={user.fullName}
          participantNumber={participantNumber}
          nisn={student.nisn ?? ""}
          className={student.class.name}
          majorName={majorName}
          majorCode={majorCode}
          academicYear={student.class.academicYear.name}
        />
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
