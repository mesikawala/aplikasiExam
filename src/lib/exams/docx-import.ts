import { inflateRawSync } from "node:zlib";

export interface ImportedQuestion {
  prompt: string;
  options: Array<{ label: "A" | "B" | "C" | "D" | "E"; content: string }>;
}

interface WordParagraph {
  text: string;
  style: string | null;
  numId: string | null;
}

const MAX_DOCUMENT_XML_BYTES = 6 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const QUESTION_LABELS = ["A", "B", "C", "D", "E"] as const;
const MIN_OPTION_COUNT = 4;

function findDocumentXml(buffer: Buffer): string {
  const eocdSignature = 0x06054b50;
  let eocdOffset = -1;
  const earliestOffset = Math.max(0, buffer.length - 65_557);

  for (let offset = buffer.length - 22; offset >= earliestOffset; offset -= 1) {
    if (buffer.readUInt32LE(offset) === eocdSignature) {
      eocdOffset = offset;
      break;
    }
  }

  if (eocdOffset < 0) throw new Error("File bukan arsip DOCX yang valid.");

  const entryCount = buffer.readUInt16LE(eocdOffset + 10);
  const centralDirectoryOffset = buffer.readUInt32LE(eocdOffset + 16);
  let cursor = centralDirectoryOffset;

  for (let index = 0; index < entryCount; index += 1) {
    if (buffer.readUInt32LE(cursor) !== 0x02014b50) {
      throw new Error("Struktur DOCX tidak dapat dibaca.");
    }

    const method = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const uncompressedSize = buffer.readUInt32LE(cursor + 24);
    const fileNameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = buffer.readUInt32LE(cursor + 42);
    const fileName = buffer
      .subarray(cursor + 46, cursor + 46 + fileNameLength)
      .toString("utf8");

    if (fileName === "word/document.xml") {
      if (uncompressedSize > MAX_DOCUMENT_XML_BYTES) {
        throw new Error("Isi dokumen terlalu besar untuk diimpor.");
      }
      if (buffer.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
        throw new Error("Bagian isi DOCX rusak.");
      }

      const localNameLength = buffer.readUInt16LE(localHeaderOffset + 26);
      const localExtraLength = buffer.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + localNameLength + localExtraLength;
      const compressed = buffer.subarray(dataStart, dataStart + compressedSize);
      let xml: Buffer;

      if (method === 0) xml = compressed;
      else if (method === 8) xml = inflateRawSync(compressed, { maxOutputLength: MAX_DOCUMENT_XML_BYTES });
      else throw new Error("Format kompresi DOCX ini belum didukung.");

      if (xml.length > MAX_DOCUMENT_XML_BYTES) {
        throw new Error("Isi dokumen terlalu besar untuk diimpor.");
      }
      return xml.toString("utf8");
    }

    cursor += 46 + fileNameLength + extraLength + commentLength;
  }

  throw new Error("File tidak memiliki isi dokumen Word.");
}

function decodeXmlText(value: string): string {
  return value
    .replace(/&#x([\da-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function parseParagraphs(xml: string): WordParagraph[] {
  return [...xml.matchAll(/<w:p(?:\s[^>]*)?>[\s\S]*?<\/w:p>/g)]
    .map(([paragraphXml]) => {
      const style = paragraphXml.match(/<w:pStyle\b[^>]*\bw:val="([^"]+)"/)?.[1] ?? null;
      const numId = paragraphXml.match(/<w:numId\b[^>]*\bw:val="([^"]+)"/)?.[1] ?? null;
      const text = [...paragraphXml.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)]
        .map(([, part]) => decodeXmlText(part))
        .join("")
        .replace(/<w:tab\b[^>]*\/>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      return { text, style, numId };
    })
    .filter((paragraph) => paragraph.text.length > 0);
}

/** Read the main Word document part and split numbered question paragraphs from choices. */
export function parseExamDocx(buffer: Buffer): ImportedQuestion[] {
  const paragraphs = parseParagraphs(findDocumentXml(buffer));
  const listParagraphs = paragraphs.filter((paragraph) => paragraph.style === "ListParagraph");
  const counts = new Map<string, number>();
  for (const paragraph of listParagraphs) {
    if (paragraph.numId) counts.set(paragraph.numId, (counts.get(paragraph.numId) ?? 0) + 1);
  }
  const dominantNumId = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  const isQuestionParagraph = (paragraph: WordParagraph) =>
    paragraph.style === "ListParagraph" &&
    (dominantNumId ? paragraph.numId === dominantNumId : true);
  const questionIndices = paragraphs
    .map((paragraph, index) => (isQuestionParagraph(paragraph) ? index : -1))
    .filter((index) => index >= 0);
  const typedQuestionIndices = paragraphs
    .map((paragraph, index) => (/^\s*\d{1,3}[.)]\s+\S/.test(paragraph.text) ? index : -1))
    .filter((index) => index >= 0);
  const typedNumberingIsSequential = typedQuestionIndices.every((paragraphIndex, index) => {
    const number = Number(paragraphs[paragraphIndex].text.match(/^\s*(\d{1,3})[.)]/)?.[1]);
    return number === index + 1;
  });
  const selectedQuestionIndices = questionIndices.length > 0
    ? questionIndices
    : typedNumberingIsSequential
      ? typedQuestionIndices
      : [];

  if (selectedQuestionIndices.length === 0) {
    throw new Error("Nomor soal tidak ditemukan. Gunakan daftar bernomor Word atau awali soal dengan 1., 2., dan seterusnya.");
  }
  if (selectedQuestionIndices.length > 100) {
    throw new Error("Maksimal 100 soal dalam satu file.");
  }

  const questions: ImportedQuestion[] = [];
  for (let index = 0; index < selectedQuestionIndices.length; index += 1) {
    const start = selectedQuestionIndices[index];
    const end = selectedQuestionIndices[index + 1] ?? paragraphs.length;
    const prompt = paragraphs[start].text.replace(/^\s*\d{1,3}[.)]\s+/, "").trim();
    const rawOptions = paragraphs.slice(start + 1, end).map((paragraph) => paragraph.text);
    let labeledCount = 0;
    while (
      labeledCount < rawOptions.length &&
      labeledCount < QUESTION_LABELS.length &&
      rawOptions[labeledCount].match(/^\s*([A-E])[.)]\s*.+/i)?.[1]?.toUpperCase() === QUESTION_LABELS[labeledCount]
    ) {
      labeledCount += 1;
    }
    const optionTexts = labeledCount >= MIN_OPTION_COUNT ? rawOptions.slice(0, labeledCount) : rawOptions;

    if (optionTexts.length < MIN_OPTION_COUNT || optionTexts.length > QUESTION_LABELS.length) {
      throw new Error(`Soal ${index + 1} harus memiliki empat atau lima pilihan (A–E).`);
    }

    const options = optionTexts.map((text, optionIndex) => {
      const match = text.match(/^\s*([A-E])[.)]\s*(.+)$/i);
      if (match && match[1].toUpperCase() !== QUESTION_LABELS[optionIndex]) {
        throw new Error(`Urutan pilihan pada soal ${index + 1} harus berurutan mulai dari A (A–E).`);
      }
      const content = (match?.[2] ?? text).trim();
      if (!content) throw new Error(`Pilihan ${QUESTION_LABELS[optionIndex]} pada soal ${index + 1} kosong.`);
      return { label: QUESTION_LABELS[optionIndex], content };
    });

    questions.push({ prompt, options });
  }

  return questions;
}

export function parseExamDocxFile(fileName: string, buffer: Buffer): ImportedQuestion[] {
  if (!fileName.toLowerCase().endsWith(".docx")) {
    throw new Error("Unggah file Word dengan format .docx.");
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    throw new Error("Ukuran file maksimal 4 MB.");
  }
  if (buffer.length < 4 || buffer.readUInt32LE(0) !== 0x04034b50) {
    throw new Error("File yang dipilih bukan dokumen DOCX yang valid.");
  }
  return parseExamDocx(buffer);
}
