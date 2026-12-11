"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

const MAX_DATA_URL_LENGTH = 340_000;
const MAX_SOURCE_FILE_SIZE = 12 * 1024 * 1024;
const MAX_SOURCE_PIXELS = 32_000_000;

function loadImage(file: File): Promise<{ image: HTMLImageElement; objectUrl: string }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => resolve({ image, objectUrl });
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Foto tidak dapat dibaca. Pilih foto JPG, PNG, atau WebP."));
    };
    image.src = objectUrl;
  });
}

async function compressPhoto(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Pilih file foto dari galeri.");
  }
  if (file.size > MAX_SOURCE_FILE_SIZE) {
    throw new Error("Ukuran foto maksimal 12 MB.");
  }

  const { image, objectUrl } = await loadImage(file);
  try {
    const sourceWidth = image.naturalWidth;
    const sourceHeight = image.naturalHeight;
    if (!sourceWidth || !sourceHeight) throw new Error("Dimensi foto tidak valid.");
    if (sourceWidth * sourceHeight > MAX_SOURCE_PIXELS) {
      throw new Error("Resolusi foto terlalu besar. Pilih foto dengan resolusi lebih rendah.");
    }

    for (const maxDimension of [512, 384, 256]) {
      const scale = Math.min(1, maxDimension / Math.max(sourceWidth, sourceHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(sourceWidth * scale));
      canvas.height = Math.max(1, Math.round(sourceHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Browser tidak dapat memproses foto ini.");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      for (const quality of [0.82, 0.68, 0.54]) {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", quality)
        );
        if (!blob) continue;
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Foto tidak dapat diproses."));
          reader.onerror = () => reject(new Error("Foto tidak dapat diproses."));
          reader.readAsDataURL(blob);
        });
        if (dataUrl.length <= MAX_DATA_URL_LENGTH) return dataUrl;
      }
    }
    throw new Error("Foto masih terlalu besar setelah dikompresi. Coba foto lain.");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

interface ProfilePhotoControlProps {
  fullName: string;
  initials: string;
  avatarUrl: string | null;
}

export function ProfilePhotoControl({ fullName, initials, avatarUrl }: ProfilePhotoControlProps) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState(avatarUrl);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const savePhoto = async (nextPhoto: string | null) => {
    setIsSaving(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/profile/avatar", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl: nextPhoto }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message ?? "Foto profil gagal disimpan.");
      }
      setPhoto(result.avatarUrl ?? null);
      setMessage(nextPhoto ? "Foto profil berhasil diperbarui." : "Foto profil berhasil dihapus.");
      router.refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Koneksi bermasalah. Coba kembali.");
    } finally {
      setIsSaving(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    setError(null);
    setMessage(null);
    setIsSaving(true);
    try {
      const compressed = await compressPhoto(file);
      await savePhoto(compressed);
    } catch (photoError) {
      setError(photoError instanceof Error ? photoError.message : "Foto tidak dapat diproses.");
      setIsSaving(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative shrink-0">
        <Avatar className="h-24 w-24">
          {photo && <AvatarImage src={photo} alt={`Foto profil ${fullName}`} />}
          <AvatarFallback className="bg-[#174a78]/10 text-2xl font-semibold text-[#174a78]">
            {initials || "?"}
          </AvatarFallback>
        </Avatar>
        <button
          type="button"
          aria-label={photo ? "Ganti foto profil" : "Pilih foto profil"}
          title={photo ? "Ganti foto profil" : "Pilih foto profil"}
          onClick={() => fileInput.current?.click()}
          disabled={isSaving}
          className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-[#174a78] shadow-sm hover:bg-slate-50 disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
        </button>
      </div>
      <div className="min-w-0">
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label="Pilih foto profil dari galeri"
          onChange={(event) => void handleFileChange(event)}
          disabled={isSaving}
        />
        {photo && (
          <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => void savePhoto(null)} disabled={isSaving}>
            <Trash2 className="h-3.5 w-3.5" />Hapus foto
          </Button>
        )}
        <p className="mt-0.5 text-xs text-slate-500">{isSaving ? "Menyimpan foto…" : "Pilih foto dari galeri"}</p>
        {error && <p role="alert" className="mt-1 max-w-64 text-xs text-red-600">{error}</p>}
        {message && <p role="status" className="mt-1 max-w-64 text-xs text-emerald-700">{message}</p>}
      </div>
    </div>
  );
}
