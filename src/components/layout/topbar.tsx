"use client";

import Link from "next/link";
import { Home, Menu } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ROLE_LABEL } from "@/config/navigation";
import { SCHOOL_INFO } from "@/data/mock-data";
import { getInitials } from "@/lib/utils";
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

        <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
          <span className="font-semibold text-slate-800">
            {SCHOOL_INFO.shortName}
          </span>
          <span>·</span>
          <span>
            {SCHOOL_INFO.academicYear} ({SCHOOL_INFO.semester})
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
          <Link href="/">
            <Home className="h-4 w-4" />
            Beranda Publik
          </Link>
        </Button>

        <div className="flex items-center gap-2.5 border-l border-slate-200 pl-3">
          <Avatar className="h-8 w-8">
            <AvatarFallback>{getInitials(user.fullName)}</AvatarFallback>
          </Avatar>
          <div className="hidden sm:flex flex-col">
            <span className="text-xs font-semibold text-slate-900 leading-none">
              {user.fullName}
            </span>
            <Badge
              variant="secondary"
              className="mt-1 w-fit px-1.5 py-0 text-[10px]"
            >
              {ROLE_LABEL[user.role]}
            </Badge>
          </div>
        </div>
      </div>
    </header>
  );
}

