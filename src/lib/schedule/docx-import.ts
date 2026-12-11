import { inflateRawSync } from "node:zlib";
import type { RoomSupervisor, ScheduleRow, ScheduleSubject } from "@/lib/schedule/types";

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const MAX_DOCUMENT_XML_BYTES = 8 * 1024 * 1024;
const DAY_NAMES = ["SENIN", "SELASA", "RABU", "KAMIS", "JUMAT", "SABTU", "MINGGU"];

function extractDocumentXml(buffer: Buffer): string {
  let endOffset = -1;
  for (let offset = buffer.length - 22; offset >= Math.max(0, buffer.length - 65_557); offset -= 1) {
    if (buffer.readUInt32LE(offset) === 0x06054b50) { endOffset = offset; break; }
  }
  if (endOffset < 0) throw new Error("File bukan dokumen DOCX yang valid.");
  const entryCount = buffer.readUInt16LE(endOffset + 10);
  let cursor = buffer.readUInt32LE(endOffset + 16);
  for (let index = 0; index < entryCount; index += 1) {
    if (cursor + 46 > buffer.length || buffer.readUInt32LE(cursor) !== 0x02014b50) {
      throw new Error("Struktur file Word tidak dapat dibaca.");
    }
    const method = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const uncompressedSize = buffer.readUInt32LE(cursor + 24);
    const nameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const localOffset = buffer.readUInt32LE(cursor + 42);
    const name = buffer.subarray(cursor + 46, cursor + 46 + nameLength).toString("utf8");
    if (name === "word/document.xml") {
      if (uncompressedSize > MAX_DOCUMENT_XML_BYTES || localOffset + 30 > buffer.length) {
        throw new Error("Isi dokumen terlalu besar untuk dibaca.");
      }
      if (buffer.readUInt32LE(localOffset) !== 0x04034b50) throw new Error("Bagian isi dokumen rusak.");
      const dataOffset = localOffset + 30 + buffer.readUInt16LE(localOffset + 26) + buffer.readUInt16LE(localOffset + 28);
      const compressed = buffer.subarray(dataOffset, dataOffset + compressedSize);
      const xml = method === 0
        ? compressed
        : method === 8
          ? inflateRawSync(compressed, { maxOutputLength: MAX_DOCUMENT_XML_BYTES })
          : null;
      if (!xml) throw new Error("Kompresi dokumen Word ini belum didukung.");
      if (xml.length > MAX_DOCUMENT_XML_BYTES) throw new Error("Isi dokumen terlalu besar untuk dibaca.");
      return xml.toString("utf8");
    }
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  throw new Error("Tabel jadwal tidak ditemukan di dokumen Word.");
}

function decodeXml(value: string): string {
  return value
    .replace(/&#x([\da-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'").replace(/&amp;/g, "&");
}

function getCellText(cellXml: string): string {
  return [...cellXml.matchAll(/<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/g)]
    .map(([, paragraph]) => {
      const parts: string[] = [];
      for (const match of paragraph.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\b[^>]*\/>|<w:br\b[^>]*\/>/g)) {
        if (match[1] !== undefined) parts.push(decodeXml(match[1]));
        else parts.push(match[0].startsWith("<w:tab") ? " " : "\n");
      }
      return parts.join("").replace(/[ \t]+/g, " ").trim();
    })
    .filter(Boolean)
    .join("\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

function readTables(xml: string): string[][][] {
  return [...xml.matchAll(/<w:tbl(?:\s[^>]*)?>([\s\S]*?)<\/w:tbl>/g)].map(([, tableXml]) =>
    [...tableXml.matchAll(/<w:tr(?:\s[^>]*)?>([\s\S]*?)<\/w:tr>/g)].map(([, rowXml]) =>
      [...rowXml.matchAll(/<w:tc(?:\s[^>]*)?>([\s\S]*?)<\/w:tc>/g)].map(([, cellXml]) => getCellText(cellXml))
    )
  );
}

function normalizeCell(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function parseClasses(line: string): ScheduleSubject {
  const suffix = line.match(/(?:^|\s+)((?:(?:XII|XI|X)(?:\s*[–—/-]\s*(?:XII|XI|X))?(?:\s+(?:AKL|AK|RPL))?(?:\s*(?:&|dan)\s*(?:AKL|AK|RPL))?|AKL|AK|RPL))\s*$/i);
  if (!suffix) return { name: normalizeCell(line) };
  const className = normalizeCell(suffix[1]).replace(/\bAK\b/gi, "AKL").replace(/\s*[-—/]\s*/g, "–");
  return {
    name: normalizeCell(line.slice(0, suffix.index).trim()),
    classes: className,
  };
}

function parseSubjects(lines: string[]): ScheduleSubject[] {
  const subjects: ScheduleSubject[] = [];
  for (const line of lines) {
    const parsed = parseClasses(line);
    if (!parsed.name) {
      const previous = subjects[subjects.length - 1];
      if (previous && parsed.classes) previous.classes = parsed.classes;
      continue;
    }
    subjects.push(parsed);
  }
  return subjects;
}

function getDayAndDate(value: string): { day: string; date: string } | null {
  const expanded = value.replace(/(SENIN|SELASA|RABU|KAMIS|JUM'?AT|MINGGU)(?=\d)/gi, "$1 ");
  const normalized = normalizeCell(expanded).toUpperCase().replace(/JUM'?AT/g, "JUMAT");
  const day = DAY_NAMES.find((name) => new RegExp("\\b" + name + "\\b").test(normalized));
  if (!day) return null;
  const dateMatch = expanded.match(/\b\d{1,2}\s+[A-ZÀ-ÖØ-Ýa-zà-öø-ÿ]+\.?\s+\d{4}\b/i)
    ?? expanded.match(/\b\d{1,2}[./-]\d{1,2}[./-]\d{4}\b/);
  const textDate = expanded
    .replace(new RegExp("\\b" + day + "\\b", "gi"), "")
    .replace(/\b(?:SENIN|SELASA|RABU|KAMIS|JUM'?AT|MINGGU)\b/gi, "")
    .replace(/^[-:,\s]+|[-:,\s]+$/g, "")
    .trim();
  const date = dateMatch?.[0] ?? textDate;
  return { day: day[0] + day.slice(1).toLowerCase(), date };
}

function parseSupervisors(value: string, room: number): RoomSupervisor[] {
  const lines = value.split(/\n/).map(normalizeCell).filter(Boolean);
  const roomEntries = lines.flatMap((line) => {
    const match = line.match(/^(?:RUANG\s*)?(\d{1,2})[.):]\s*(.+)$/i);
    return match ? [{ room: Number(match[1]), teacher: normalizeCell(match[2]) }] : [];
  });
  if (roomEntries.length) return roomEntries;
  const names = lines.map((line) => line.replace(/^\d+[.)]?\s*/, "")).filter(Boolean);
  return names.length ? [{ room, teacher: names.join(", ") }] : [];
}

function parseScheduleTable(table: string[][]): ScheduleRow[] {
  const headerIndex = table.findIndex((cells) => {
    const joined = cells.join(" ").toUpperCase();
    return joined.includes("WAKTU") && (joined.includes("HARI") || joined.includes("TANGGAL"));
  });
  if (headerIndex < 0) return [];
  const header = table[headerIndex].map((cell) => normalizeCell(cell).toUpperCase());
  const timeIndex = header.findIndex((cell) => cell.includes("WAKTU"));
  const combinedDayDateIndex = header.findIndex((cell) => cell.includes("HARI") && cell.includes("TANGGAL"));
  const separateDayIndex = header.findIndex((cell) => cell.includes("HARI"));
  const separateDateIndex = header.findIndex((cell) => cell.includes("TANGGAL") || cell === "TGL");
  const dayIndex = combinedDayDateIndex >= 0 ? combinedDayDateIndex : separateDayIndex >= 0 ? separateDayIndex : separateDateIndex;
  const dateIndex = combinedDayDateIndex >= 0 || separateDayIndex < 0 ? -1 : separateDateIndex;
  const subjectIndex = header.findIndex((cell) => cell.includes("MATA") || cell.includes("PELAJARAN"));
  if (timeIndex < 0 || dayIndex < 0 || subjectIndex < 0) return [];
  const classIndex = header.findIndex((cell, index) => index !== subjectIndex && /^(KELAS|JURUSAN|TINGKAT)(?:\s*\/\s*(KELAS|JURUSAN|TINGKAT))?$/.test(cell));
  let roomColumns = header.flatMap((cell, index) => {
    const match = cell.match(/^(?:RUANG|PENGAWAS(?:\s+RUANG)?)\s*(\d{1,2})$/);
    return match ? [{ index, room: Number(match[1]) }] : [];
  });
  let dataStartIndex = headerIndex + 1;
  if (!roomColumns.length) {
    const numberedHeaderIndex = table.findIndex((cells, index) => index > headerIndex && index <= headerIndex + 2 &&
      [1, 2, 3, 4, 5].every((room) => cells.some((cell) => normalizeCell(cell) === String(room))));
    if (numberedHeaderIndex >= 0) {
      const roomHeader = table[numberedHeaderIndex];
      roomColumns = roomHeader.flatMap((cell, index) => {
        const room = Number(normalizeCell(cell));
        return room >= 1 && room <= 5 ? [{ index, room }] : [];
      });
      dataStartIndex = numberedHeaderIndex + 1;
    }
  }
  const genericSupervisorIndex = header.findIndex((cell) => /PENGAWAS/.test(cell) && !/^\s*PENGAWAS\s+(?:RUANG\s*)?\d+\s*$/.test(cell));
  const excluded = new Set([dayIndex, dateIndex, timeIndex, subjectIndex, classIndex, ...roomColumns.map(({ index }) => index), genericSupervisorIndex].filter((index) => index >= 0));
  const inferredRoomColumns = roomColumns.length
    ? roomColumns
    : genericSupervisorIndex >= 0
      ? [{ index: genericSupervisorIndex, room: 1 }]
      : header.map((_, index) => index).filter((index) => index > subjectIndex && !excluded.has(index)).slice(0, 5).map((index, order) => ({ index, room: order + 1 }));
  let currentDay = "";
  let currentDate = "";
  let previousSupervisors = new Map<number, RoomSupervisor>();
  const rows: ScheduleRow[] = [];

  for (const cells of table.slice(dataStartIndex)) {
    const dayInfo = getDayAndDate([cells[dayIndex] ?? "", dateIndex >= 0 ? cells[dateIndex] ?? "" : ""].filter(Boolean).join(" "));
    if (dayInfo) {
      if (currentDate !== dayInfo.date || currentDay !== dayInfo.day) previousSupervisors = new Map();
      currentDay = dayInfo.day;
      currentDate = dayInfo.date;
    }
    const time = normalizeCell(cells[timeIndex] ?? "")
      .replace(/\bWIB\b/gi, "")
      .replace(/[.]/g, ":")
      .replace(/\s*(?:[-–—]|s\.?\s*d\.?|s\/d|sampai|hingga|to)\s*/i, "–")
      .trim();
    if (!/^\d{1,2}:\d{2}–\d{1,2}:\d{2}$/.test(time)) continue;
    const lines = (cells[subjectIndex] ?? "").split(/\n/).map(normalizeCell).filter(Boolean);
    const isBreak = lines.some((line) => /^istirahat$/i.test(line));
    if (lines.some((line) => /^remedial$/i.test(line)) && !currentDate) currentDate = "Remedial";
    let subjects = isBreak ? [{ name: "Istirahat" }] : parseSubjects(lines);
    if (!subjects.length && !isBreak) continue;
    if (classIndex >= 0 && cells[classIndex]) {
      const classLabels = normalizeCell(cells[classIndex]).replace(/\bAK\b/gi, "AKL").replace(/\s*[-—/]\s*/g, "–");
      subjects = subjects.map((subject) => subject.classes ? subject : { ...subject, classes: classLabels });
    }
    if (isBreak) previousSupervisors.clear();
    const supervisors = inferredRoomColumns.flatMap(({ index, room }) => {
      const parsed = parseSupervisors(cells[index] ?? "", room);
      for (const supervisor of parsed) previousSupervisors.set(supervisor.room, supervisor);
      return isBreak ? [] : parsed.length ? parsed : previousSupervisors.has(room) ? [previousSupervisors.get(room)!] : [];
    });
    rows.push({ day: currentDay || "Jadwal", date: currentDate, time, subjects, supervisors, ...(isBreak ? { isBreak: true } : {}) });
  }
  return rows;
}

function getDateRange(rows: ScheduleRow[]): string {
  const dates = [...new Set(rows.map((row) => row.date).filter((date) => date && !/^remedial$/i.test(date)))];
  if (!dates.length) return "Jadwal terbaru";
  return dates.length === 1 ? dates[0] : dates[0] + " – " + dates[dates.length - 1];
}

export function parseSchoolScheduleDocx(fileName: string, buffer: Buffer) {
  if (!fileName.toLowerCase().endsWith(".docx")) throw new Error("Unggah dokumen Word dengan format .docx.");
  if (buffer.length > MAX_UPLOAD_BYTES) throw new Error("Ukuran file maksimal 4 MB.");
  if (buffer.length < 4 || buffer.readUInt32LE(0) !== 0x04034b50) throw new Error("File yang dipilih bukan DOCX yang valid.");
  const tables = readTables(extractDocumentXml(buffer));
  const rows = tables.map(parseScheduleTable).find((candidate) => candidate.length > 0) ?? [];
  if (!rows.length) {
    throw new Error("Tabel jadwal tidak terbaca. Pastikan kolomnya memuat Hari/Tanggal, Waktu, Mata Pelajaran, dan ruang.");
  }
  if (rows.length > 200) throw new Error("Maksimal 200 baris sesi dalam satu jadwal.");
  return { title: "Jadwal Ujian", dateRange: getDateRange(rows), rows };
}
