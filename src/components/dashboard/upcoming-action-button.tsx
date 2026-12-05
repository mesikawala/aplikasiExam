"use client";

import { useState } from "react";
import { Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, type ButtonProps } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface UpcomingActionButtonProps {
  label: string;
  featureTitle: string;
  phaseLabel?: string;
  description: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
}

export function UpcomingActionButton({
  label,
  featureTitle,
  phaseLabel = "Tahap Berikutnya",
  description,
  variant = "outline",
  size = "sm",
  className,
}: UpcomingActionButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        onClick={() => setOpen(true)}
        className={className}
      >
        <span>{label}</span>
        <Badge variant="muted" className="ml-1 px-1.5 py-0 text-[10px]">
          {phaseLabel}
        </Badge>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <div className="mb-2 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700 border border-blue-100">
                <Info className="h-4 w-4" />
              </div>
              <Badge variant="secondary">{phaseLabel}</Badge>
            </div>
            <DialogTitle>{featureTitle}</DialogTitle>
            <DialogDescription className="pt-1 leading-relaxed text-slate-600">
              {description}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" onClick={() => setOpen(false)}>
              Mengerti
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

