import { createHash } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const subjectNames = [
  "Bahasa Lampung",
  "Pendidikan Agama Islam",
  "Pendidikan Pancasila",
  "Kreativitas, Inovasi dan Kewirausahaan",
  "Sejarah Indonesia",
  "Tajwid",
  "Akuntansi Dasar",
  "Administrasi Pajak",
  "Akuntansi Keuangan",
  "Dasar-Dasar Akuntansi dan Keuangan Lembaga",
  "Bahasa Indonesia",
  "Praktikum Akuntansi Perusahaan Jasa, Dagang, dan Manufaktur",
  "Praktikum Akuntansi Lembaga/Instansi Pemerintah",
  "Pendidikan Agama dan Budi Pekerti",
  "Pendidikan Anti Korupsi",
  "Pendidikan Jasmani, Olahraga dan Kesehatan",
  "Bahasa Inggris",
  "Matematika",
  "Dasar-Dasar Rekayasa Pengembangan Perangkat Lunak",
  "Pemrograman Dasar",
  "Pemrograman Web dan Perangkat Bergerak",
  "Komputer Akuntansi",
  "Project IPAS",
  "Perbankan Dasar",
  "Aplikasi Pengolahan Angka atau Spreadsheet",
  "Informatika",
  "K3LH",
  "Basis Data",
  "Pemrograman Perangkat Lunak",
  "Seni Budaya",
  "Pemrograman Perangkat Bergerak",
  "Aswaja",
  "Etika Profesi",
];

async function main() {
  const existingSubjects = await prisma.subject.findMany({
    select: { id: true, code: true, name: true, isActive: true },
  });
  const operations = [];
  const keptIds = new Set();
  let created = 0;
  let reactivated = 0;
  let duplicateCount = 0;

  for (const name of subjectNames) {
    const matches = existingSubjects.filter((subject) => subject.name === name);
    const kept = matches.find((subject) => subject.isActive) ?? matches[0];
    if (kept) {
      keptIds.add(kept.id);
      if (!kept.isActive) {
        operations.push(prisma.subject.update({
          where: { id: kept.id },
          data: { isActive: true },
        }));
        reactivated += 1;
      }
      for (const duplicate of matches) {
        if (duplicate.id !== kept.id && duplicate.isActive) duplicateCount += 1;
      }
    } else {
      const suffix = createHash("sha256").update(name).digest("hex").slice(0, 10).toUpperCase();
      const codeCollision = existingSubjects.some((subject) => subject.code === `MAPEL-${suffix}`);
      if (codeCollision) throw new Error(`Kode mapel otomatis sudah dipakai untuk: ${name}`);
      operations.push(prisma.subject.create({
        data: {
          code: `MAPEL-${suffix}`,
          name,
          category: "Umum",
          isActive: true,
        },
      }));
      created += 1;
    }
  }

  const idsToDeactivate = existingSubjects
    .filter((subject) => subject.isActive && !keptIds.has(subject.id))
    .map((subject) => subject.id);
  if (idsToDeactivate.length) {
    operations.push(prisma.subject.updateMany({
      where: { id: { in: idsToDeactivate } },
      data: { isActive: false },
    }));
  }

  if (operations.length) {
    await prisma.$transaction(operations, { maxWait: 15_000, timeout: 30_000 });
  }
  const deactivated = idsToDeactivate.length;
  const activeAfter = await prisma.subject.findMany({
    where: { isActive: true },
    select: { name: true },
  });
  const expected = new Set(subjectNames);
  const actual = new Set(activeAfter.map((subject) => subject.name));
  const unexpected = [...actual].filter((name) => !expected.has(name));
  const missing = [...expected].filter((name) => !actual.has(name));
  if (unexpected.length || missing.length || activeAfter.length !== subjectNames.length) {
    throw new Error(`Verifikasi katalog gagal: ${activeAfter.length} aktif, ${missing.length} belum ada, ${unexpected.length} di luar daftar.`);
  }

  console.log(JSON.stringify({ created, reactivated, deactivated, duplicatesDeactivated: duplicateCount, allowed: subjectNames.length, verifiedActive: activeAfter.length }));
}

main()
  .catch((error) => {
    console.error("Gagal menyelaraskan katalog mata pelajaran.", error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
