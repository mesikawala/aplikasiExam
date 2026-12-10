"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  Building2,
  CalendarRange,
  ClipboardList,
  FileQuestion,
  FileUp,
  GraduationCap,
  Info,
  LayoutDashboard,
  LogOut,
  PlayCircle,
  ShieldAlert,
  UserCheck,
  UserRound,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  SIDEBAR_NAV_BY_ROLE,
  type NavIconName,
  type SidebarNavItem,
} from "@/config/navigation";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/types/auth";

const NAV_ICON_MAP: Record<NavIconName, React.ComponentType<{ className?: string }>> = {
  "layout-dashboard": LayoutDashboard,
  users: Users,
  "user-check": UserCheck,
  "book-open": BookOpen,
  "building-2": Building2,
  "calendar-range": CalendarRange,
  "clipboard-list": ClipboardList,
  "file-question": FileQuestion,
  "file-up": FileUp,
  "play-circle": PlayCircle,
  award: Award,
  "graduation-cap": GraduationCap,
  "shield-alert": ShieldAlert,
  "user-round": UserRound,
};

interface AppSidebarProps {
  user: SessionUser;
  onNavigate?: () => void;
}

export function AppSidebar({ user, onNavigate }: AppSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [selectedUpcoming, setSelectedUpcoming] = useState<SidebarNavItem | null>(
    null
  );
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const items = SIDEBAR_NAV_BY_ROLE[user.role];
  const visibleItems =
    user.role === "ADMIN"
      ? items.filter((item) => item.status !== "upcoming")
      : items;

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
      router.replace("/login");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#174a78] text-white">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div className="flex flex-col">
          <span className="text-base font-medium leading-none text-slate-900">
            EduTest
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-3 text-xs font-medium text-slate-500">
          Menu
        </p>
        <nav className="space-y-1" aria-label="Menu dashboard">
          {visibleItems.map((item) => {
            const Icon = NAV_ICON_MAP[item.icon];
            const isActive = item.status === "active" && pathname === item.href;

            if (item.status === "upcoming") {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedUpcoming(item)}
                  className="flex min-h-9 w-full cursor-pointer items-center justify-between rounded-lg px-3 text-left text-sm font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
                  title={item.phaseNote}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="h-4 w-4 shrink-0 text-slate-400" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <Badge variant="muted" className="ml-2 shrink-0 px-1.5 py-0 text-[10px]">
                    Segera
                  </Badge>
                </button>
              );
            }

            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "flex min-h-9 items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors",
                  isActive
                    ? "border border-slate-200 bg-[#edf2f5] text-[#174a78]"
                    : "text-slate-600 hover:bg-slate-100 hover:text-[#174a78]"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isActive ? "text-[#174a78]" : "text-slate-500"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <Separator />

      <div className="p-4 space-y-3">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
          <p className="truncate text-xs font-semibold text-slate-900">
            {user.fullName}
          </p>
          {user.role === "ADMIN" ? (
            <p className="mt-0.5 truncate text-[11px] font-medium text-emerald-700">
              Admin
            </p>
          ) : (
            <p className="mt-0.5 truncate text-[11px] text-slate-500">
              {user.identifierLabel}: {user.identifierValue}
            </p>
          )}
          {user.classLabel && (
            <Badge variant="secondary" className="mt-2 text-[10px]">
              Kelas {user.classLabel}
            </Badge>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full justify-start text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
          onClick={handleLogout}
          disabled={isLoggingOut}
        >
          <LogOut className="h-4 w-4" />
          {isLoggingOut ? "Keluar..." : "Keluar dari Akun"}
        </Button>
      </div>

      <Dialog
        open={Boolean(selectedUpcoming)}
        onOpenChange={(open) => {
          if (!open) setSelectedUpcoming(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <div className="mb-2 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-blue-700">
                <Info className="h-4 w-4" />
              </div>
              <Badge variant="secondary">Modul Tahap Berikutnya</Badge>
            </div>
            <DialogTitle>{selectedUpcoming?.label}</DialogTitle>
            <DialogDescription className="pt-1 leading-relaxed text-slate-600">
              {selectedUpcoming?.phaseNote ??
                "Fitur ini sedang disiapkan untuk tahap pengembangan berikutnya."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" onClick={() => setSelectedUpcoming(null)}>
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

