"use client";

export function BrandCredit({ className = "" }: { className?: string }) {
  return (
    <p className={`text-center text-xs text-slate-400 ${className}`}>
      © 2026 EduTest <span aria-hidden="true">·</span> Dikembangkan oleh Mesi Kawala
    </p>
  );
}
