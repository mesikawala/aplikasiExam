"use client";

import { useEffect } from "react";
import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";

type ExamSecurityPlugin = {
  getState(): Promise<{ inMultiWindow: boolean }>;
  addListener(eventName: "multiWindowChanged", listener: (state: { active: boolean }) => void): Promise<PluginListenerHandle>;
  addListener(eventName: "appPaused" | "appResumed", listener: (state: { at: number }) => void): Promise<PluginListenerHandle>;
};

const ExamSecurity = registerPlugin<ExamSecurityPlugin>("ExamSecurity");

async function reportViolation(reason: "SPLIT_SCREEN" | "APP_BACKGROUND") {
  try {
    const response = await fetch("/api/student/exam-violations", {
      method: "POST",
      credentials: "same-origin",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });
    if (response.status === 202) {
      window.dispatchEvent(new Event("edutest:exam-locked"));
    }
  } catch {
    // The exam room checks native state again when it resumes and reports split-screen there.
  }
}

export function StudentAntiViolationGuard() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let disposed = false;
    let pausedAt: number | null = null;
    const listeners: PluginListenerHandle[] = [];
    const addListener = async () => {
      const [multiWindow, appPaused, appResumed] = await Promise.all([
        ExamSecurity.addListener("multiWindowChanged", ({ active }) => {
          if (active) void reportViolation("SPLIT_SCREEN");
        }),
        ExamSecurity.addListener("appPaused", ({ at }) => {
          pausedAt = at;
        }),
        ExamSecurity.addListener("appResumed", ({ at }) => {
          if (pausedAt !== null && at - pausedAt >= 5_000) {
            void reportViolation("APP_BACKGROUND");
          }
          pausedAt = null;
          void ExamSecurity.getState().then(({ inMultiWindow }) => {
            if (inMultiWindow) void reportViolation("SPLIT_SCREEN");
          }).catch(() => undefined);
        }),
      ]);
      if (disposed) {
        void multiWindow.remove();
        void appPaused.remove();
        void appResumed.remove();
      } else {
        listeners.push(multiWindow, appPaused, appResumed);
        void ExamSecurity.getState().then(({ inMultiWindow }) => {
          if (inMultiWindow) void reportViolation("SPLIT_SCREEN");
        }).catch(() => undefined);
      }
    };

    void addListener();
    void ExamSecurity.getState().then(({ inMultiWindow }) => {
      if (inMultiWindow) void reportViolation("SPLIT_SCREEN");
    }).catch(() => undefined);

    return () => {
      disposed = true;
      for (const listener of listeners) void listener.remove();
    };
  }, []);

  return null;
}
