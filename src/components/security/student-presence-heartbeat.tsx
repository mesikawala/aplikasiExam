"use client";

import { useEffect } from "react";

export function StudentPresenceHeartbeat() {
  useEffect(() => {
    let stopped = false;
    const sendHeartbeat = async () => {
      if (stopped || document.visibilityState !== "visible") return;
      try {
        await fetch("/api/student/presence", {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          keepalive: true,
        });
      } catch {
        // A missed heartbeat expires naturally; it should not interrupt the student.
      }
    };

    void sendHeartbeat();
    const interval = window.setInterval(() => void sendHeartbeat(), 30_000);
    document.addEventListener("visibilitychange", sendHeartbeat);
    return () => {
      stopped = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", sendHeartbeat);
    };
  }, []);

  return null;
}
