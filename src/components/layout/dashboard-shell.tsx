"use client";

import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { X } from "lucide-react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { BrandCredit } from "@/components/layout/brand-credit";
import { StudentAntiViolationGuard } from "@/components/security/student-anti-violation-guard";
import { StudentPresenceHeartbeat } from "@/components/security/student-presence-heartbeat";
import { Topbar } from "@/components/layout/topbar";
import type { SessionUser } from "@/types/auth";

interface DashboardShellProps {
  user: SessionUser;
  children: React.ReactNode;
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (user.role !== "STUDENT" || Capacitor.isNativePlatform()) return;

    let loggingOut = false;
    const endStudentSession = (redirect: boolean) => {
      if (loggingOut) return;
      loggingOut = true;
      void fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        keepalive: true,
      }).finally(() => {
        if (redirect) window.location.replace("/login");
      });
    };
    const handleVisibilityChange = () => {
      if (document.hidden) endStudentSession(true);
    };
    const handlePageHide = () => endStudentSession(false);

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, [user.role]);

  return (
    <div className="flex h-dvh overflow-hidden bg-white">
      {user.role === "STUDENT" && <StudentAntiViolationGuard />}
      {user.role === "STUDENT" && <StudentPresenceHeartbeat />}
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 bg-[#174a78] lg:block">
        <AppSidebar user={user} />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col overflow-hidden rounded-r-3xl bg-[#174a78] shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-3.5 z-10 rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
              aria-label="Tutup menu sidebar"
            >
              <X className="h-5 w-5" />
            </button>
            <AppSidebar
              user={user}
              onNavigate={() => setMobileMenuOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-white">
        <Topbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl space-y-6">{children}</div>
          <BrandCredit className="mx-auto mt-8 max-w-6xl pb-1" />
        </main>
      </div>
    </div>
  );
}

