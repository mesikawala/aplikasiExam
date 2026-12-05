"use client";

import { Menu } from "lucide-react";
import type { SessionUser } from "@/types/auth";

interface TopbarProps {
  user: SessionUser;
  onOpenMobileMenu: () => void;
}

export function Topbar({ user, onOpenMobileMenu }: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-blue-50 lg:hidden cursor-pointer"
          aria-label="Buka menu sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      <div className="flex items-center">
        <span className="text-sm font-semibold text-slate-900">
          {user.fullName}
        </span>
      </div>
    </header>
  );
}
