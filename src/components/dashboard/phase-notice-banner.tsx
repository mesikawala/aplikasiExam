import { Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface PhaseNoticeBannerProps {
  title: string;
  description: string;
}

export function PhaseNoticeBanner({
  title,
  description,
}: PhaseNoticeBannerProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-white">
          <Info className="h-4 w-4" />
        </div>
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-blue-950">{title}</p>
          <p className="text-xs leading-relaxed text-blue-900/80">
            {description}
          </p>
        </div>
      </div>
      <Badge variant="secondary" className="w-fit shrink-0 bg-white">
        Fondasi Tahap 1 · Data Contoh
      </Badge>
    </div>
  );
}

