"use client";

import { Menu } from "lucide-react";

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

export function Topbar({ onOpenMobileMenu }: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center border-b border-slate-200 bg-white px-4 sm:px-6 lg:hidden">
      <button
        type="button"
        onClick={onOpenMobileMenu}
        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-blue-50"
        aria-label="Buka menu sidebar"
      >
        <Menu className="h-5 w-5" />
      </button>
    </header>
  );
}