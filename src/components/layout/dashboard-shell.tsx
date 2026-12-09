"use client";

import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { X } from "lucide-react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { StudentAntiViolationGuard } from "@/components/security/student-anti-violation-guard";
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
    <div className="flex min-h-screen bg-slate-50">
      {user.role === "STUDENT" && <StudentAntiViolationGuard />}
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen">
          <AppSidebar user={user} />
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-3.5 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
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
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
}

