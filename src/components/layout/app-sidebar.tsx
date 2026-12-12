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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

  const displayName = user.role === "ADMIN" ? "Administrator" : user.fullName;
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  const profileSubtitle =
    user.role === "ADMIN"
      ? "Admin"
      : `${user.identifierLabel}: ${user.identifierValue}`;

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
    <div className="flex h-full flex-col bg-[#174a78] text-white">
      <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div className="flex flex-col">
          <span className="text-base font-semibold leading-none text-white">
            EduTest
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-4 pl-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wide text-white/50">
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
                  className="flex min-h-9 w-full cursor-pointer items-center justify-between rounded-l-2xl pl-3 pr-4 text-left text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                  title={item.phaseNote}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="ml-2 shrink-0 rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-medium text-white">
                    Segera
                  </span>
                </button>
              );
            }

            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "relative flex min-h-9 items-center gap-2.5 rounded-l-2xl pl-3 pr-4 text-sm font-medium transition-colors",
                  isActive
                    ? "text-[#174a78]"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                )}
              >
                {isActive && (
                  <span
                    aria-hidden
                    className="absolute inset-y-0 left-0 right-0 z-0 origin-right rounded-l-2xl bg-white motion-safe:animate-[nav-highlight-in_260ms_ease-out]"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4 shrink-0" />
                <span className="relative z-10 truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <Separator className="bg-white/10" />

      <div className="space-y-3 p-4">
        <div className="rounded-xl border border-white/10 bg-white/5 p-3">
          <div className="flex items-center gap-3">
            <Avatar className="h-9 w-9 border-2 border-white/20">
              {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={`Foto profil ${displayName}`} />}
              <AvatarFallback className="bg-white/15 text-xs font-semibold text-white">
                {initials || "?"}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {displayName}
              </p>
              <p className="truncate text-[11px] text-white/60">
                {profileSubtitle}
              </p>
            </div>
          </div>
          {user.classLabel && (
            <span className="mt-2 inline-block rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-medium text-white">
              Kelas {user.classLabel}
            </span>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full justify-start border-white/20 bg-transparent text-white hover:border-white/30 hover:bg-white/10 hover:text-white"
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
