"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";
import Link from "next/link";
import { AlertCircle, ArrowLeft, ArrowRight, Check, Clock3, Loader2, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface RoomQuestion {
  id: string;
  prompt: string;
  options: Array<{ id: string; label: string; content: string }>;
}

interface RoomPayload {
  success: true;
  exam: {
    id: string;
    title: string;
    subjectName: string;
    teacherName: string;
    durationMinutes: number;
    questions: RoomQuestion[];
  };
  attempt: {
    id: string;
    status: "IN_PROGRESS" | "SUBMITTED" | "GRADED";
    startedAt: string;
    submittedAt: string | null;
    deadlineAt: string;
    remainingSeconds: number;
    result: { totalScore: number; maxScore: number; percentage: number } | null;
  };
  answers: Array<{ questionId: string; selectedOptionId: string | null }>;
}

interface StudentExamRoomProps {
  examId: string;
}

type ExamSecurityPlugin = {
  getState(): Promise<{ inMultiWindow: boolean }>;
  getIntegrityToken(options: { requestHash: string }): Promise<{ token: string }>;
  addListener(eventName: "multiWindowChanged", listener: (state: { active: boolean }) => void): Promise<PluginListenerHandle>;
};

const ExamSecurity = registerPlugin<ExamSecurityPlugin>("ExamSecurity");
const REQUIRE_ANDROID_EXAM_APP = process.env.NEXT_PUBLIC_EDUTEST_REQUIRE_ANDROID_EXAM_APP === "true";

async function getExamRequestHeaders(
  url: string,
  method: "POST" | "PATCH",
  body = "",
  requestIntegrityToken = false,
): Promise<Record<string, string>> {
  const platform = Capacitor.getPlatform();
  const headers: Record<string, string> = {};
  if (REQUIRE_ANDROID_EXAM_APP && platform === "android" && requestIntegrityToken) {
    const requestUrl = new URL(url, window.location.origin);
    const path = `${requestUrl.pathname}${requestUrl.search}`;
    const canonicalRequest = `${method}\n${path}\n${body}`;
    const digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonicalRequest));
    const requestHash = btoa(String.fromCharCode(...new Uint8Array(digest)))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/g, "");
    const proof = await ExamSecurity.getIntegrityToken({ requestHash });
    headers["x-edutest-integrity-token"] = proof.token;
  }
  return headers;
}

function formatTime(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  return [hours, minutes, rest].map((part) => String(part).padStart(2, "0")).join(":");
}

export function StudentExamRoom({ examId }: StudentExamRoomProps) {
  const [room, setRoom] = useState<RoomPayload | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timerTick, setTimerTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [highlightedUnansweredIds, setHighlightedUnansweredIds] = useState<string[]>([]);
  const [submitWarningCount, setSubmitWarningCount] = useState(0);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [message, setMessage] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [reviewState, setReviewState] = useState<"PENDING" | "REJECTED" | null>(null);
  const saveQueue = useRef(new Map<string, Promise<void>>());
  const savedAnswers = useRef(new Map<string, string>());
  const timerAnchor = useRef<{ seconds: number; performanceTime: number } | null>(null);
  const answersRef = useRef(answers);
  const submitLock = useRef(false);
  const submitRef = useRef<(automatic: boolean) => Promise<void>>(async () => {});
  const openingAttempt = useRef(false);
  const roomLoaded = useRef(false);
  const pendingSplitDetection = useRef(false);
  answersRef.current = answers;

  const openAttempt = useCallback(async (forceMultiWindow = false) => {
      if (forceMultiWindow) pendingSplitDetection.current = true;
      if (openingAttempt.current) return;
      openingAttempt.current = true;
      if (!roomLoaded.current) setLoading(true);
      setFatalError(null);
      try {
        let inMultiWindow = pendingSplitDetection.current;
        if (!inMultiWindow && Capacitor.isNativePlatform()) {
          const state = await ExamSecurity.getState();
          inMultiWindow = state.inMultiWindow;
        }
        const requestStartedAt = performance.now();
        const endpoint = `/api/student/exams/${encodeURIComponent(examId)}/attempt`;
        const headers = await getExamRequestHeaders(endpoint, "POST", "", !roomLoaded.current);
        const response = await fetch(endpoint, {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          headers: {
            ...headers,
            ...(inMultiWindow ? { "x-edutest-multi-window": "true" } : {}),
          },
        });
        const result = await response.json();
        if (!response.ok || !result.success) {
          if (response.status !== 0 && response.status !== 429 && response.status < 500) {
            pendingSplitDetection.current = false;
          }
          if (response.status === 403 && result.code === "ANDROID_APP_REQUIRED") {
            throw new Error("Ujian hanya tersedia di aplikasi EduTest Android. Buka APK EduTest untuk mulai atau melanjutkan ujian.");
          }
          if (response.status === 423 && result.code === "VIOLATION_PENDING") {
            setReviewState("PENDING");
            setFatalError(null);
            return;
          }
          if (response.status === 403 && result.code === "VIOLATION_REJECTED") {
            setReviewState("REJECTED");
            setFatalError(null);
            return;
          }
          throw new Error(result.message ?? "Ruang ujian gagal dibuka.");
        }
        pendingSplitDetection.current = false;
        const payload = result as RoomPayload;
        const requestElapsedSeconds = (performance.now() - requestStartedAt) / 1000;
        payload.attempt.remainingSeconds = Math.max(
          0,
          payload.attempt.remainingSeconds - requestElapsedSeconds
        );
        const saved = Object.fromEntries(
          payload.answers
            .filter((answer) => answer.selectedOptionId)
            .map((answer) => [answer.questionId, answer.selectedOptionId as string])
        );
        setRoom(payload);
        roomLoaded.current = true;
        setReviewState(null);
        setAnswers(saved);
        answersRef.current = saved;
        savedAnswers.current = new Map(Object.entries(saved));
        timerAnchor.current = {
          seconds: payload.attempt.remainingSeconds,
          performanceTime: performance.now(),
        };
        setTimerTick(performance.now());
        if (payload.attempt.status !== "IN_PROGRESS") {
          setMessage("Jawaban ujian ini sudah dikumpulkan.");
        }
      } catch (error) {
        setFatalError(error instanceof Error ? error.message : "Ruang ujian gagal dibuka.");
      } finally {
        setLoading(false);
        openingAttempt.current = false;
      }
  }, [examId]);

  useEffect(() => {
    let active = true;
    let listener: PluginListenerHandle | null = null;
    void openAttempt();
    if (Capacitor.isNativePlatform()) {
      void ExamSecurity.addListener("multiWindowChanged", ({ active: inMultiWindow }) => {
        if (active && inMultiWindow) {
          setReviewState("PENDING");
          void openAttempt(true);
        }
      }).then((handle) => {
        if (active) {
          listener = handle;
          void ExamSecurity.getState().then(({ inMultiWindow }) => {
            if (active && inMultiWindow) {
              setReviewState("PENDING");
              void openAttempt(true);
            }
          }).catch(() => undefined);
        }
        else void handle.remove();
      });
    }
    return () => {
      active = false;
      if (listener) void listener.remove();
    };
  }, [openAttempt]);

  useEffect(() => {
    if (reviewState !== "PENDING") return;
    const poll = window.setInterval(() => void openAttempt(), 8000);
    return () => window.clearInterval(poll);
  }, [openAttempt, reviewState]);

  useEffect(() => {
    if (room?.attempt.status !== "IN_PROGRESS" || reviewState) return;
    const heartbeat = window.setInterval(async () => {
      try {
        if (Capacitor.isNativePlatform()) {
          const state = await ExamSecurity.getState();
          if (state.inMultiWindow) {
            void openAttempt(true);
            return;
          }
        }
        const endpoint = `/api/student/exams/${encodeURIComponent(examId)}/attempt`;
        const body = JSON.stringify({ action: "heartbeat" });
        const headers = await getExamRequestHeaders(endpoint, "PATCH", body);
        const response = await fetch(endpoint, {
          method: "PATCH",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json", ...headers },
          body,
        });
        const result = await response.json();
        if (response.status === 423 && result.code === "VIOLATION_PENDING") {
          setReviewState("PENDING");
        } else if (response.status === 403 && result.code === "VIOLATION_REJECTED") {
          setReviewState("REJECTED");
        }
      } catch {
        // The server treats a heartbeat gap as a reviewable timeout if the student returns.
      }
    }, 30_000);
    return () => window.clearInterval(heartbeat);
  }, [examId, openAttempt, reviewState, room?.attempt.status]);

  useEffect(() => {
    const handleLocked = () => setReviewState("PENDING");
    window.addEventListener("edutest:exam-locked", handleLocked);
    return () => window.removeEventListener("edutest:exam-locked", handleLocked);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setTimerTick(performance.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (highlightedUnansweredIds.length === 0) return;
    const timeout = window.setTimeout(() => {
      setHighlightedUnansweredIds([]);
    }, 8000);
    return () => window.clearTimeout(timeout);
  }, [highlightedUnansweredIds]);

  const queueAnswerSave = useCallback(
    (questionId: string, selectedOptionId: string) => {
      setSaveState("saving");
      setMessage(null);
      const previous = saveQueue.current.get(questionId) ?? Promise.resolve();
      let task: Promise<void>;
      task = previous
        .catch(() => undefined)
        .then(async () => {
          const latestOptionId = answersRef.current[questionId] ?? selectedOptionId;
          const endpoint = `/api/student/exams/${encodeURIComponent(examId)}/attempt`;
          const body = JSON.stringify({
            action: "answer",
            questionId,
            selectedOptionId: latestOptionId,
          });
          const headers = await getExamRequestHeaders(endpoint, "PATCH", body);
          const response = await fetch(endpoint, {
            method: "PATCH",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json", ...headers },
            body,
          });
          const result = await response.json();
          if (!response.ok || !result.success) {
            if (response.status === 423 && result.code === "VIOLATION_PENDING") setReviewState("PENDING");
            if (response.status === 403 && result.code === "VIOLATION_REJECTED") setReviewState("REJECTED");
            throw new Error(result.message ?? "Jawaban belum tersimpan.");
          }
          savedAnswers.current.set(questionId, latestOptionId);
          setMessage(null);
        })
        .catch((error: unknown) => {
          setSaveState("error");
          setMessage(error instanceof Error ? error.message : "Jawaban belum tersimpan.");
        })
        .finally(() => {
          if (saveQueue.current.get(questionId) === task) {
            saveQueue.current.delete(questionId);
          }
          if (saveQueue.current.size === 0) {
            const hasUnsavedAnswers = Object.entries(answersRef.current).some(
              ([savedQuestionId, optionId]) =>
                savedAnswers.current.get(savedQuestionId) !== optionId
            );
            setSaveState(hasUnsavedAnswers ? "error" : "saved");
          }
        });
      saveQueue.current.set(questionId, task);
    },
    [examId]
  );

  const submitAttempt = useCallback(
    async (automatic: boolean) => {
      if (!room || room.attempt.status !== "IN_PROGRESS" || submitLock.current) return;
      submitLock.current = true;
      setSubmitting(true);
      setMessage(automatic ? "Waktu habis. Mengumpulkan jawaban…" : null);

      const pending = [...saveQueue.current.values()];
      if (pending.length > 0) await Promise.all(pending);

      const unsaved = Object.entries(answersRef.current).some(
        ([questionId, optionId]) => savedAnswers.current.get(questionId) !== optionId
      );
      if (unsaved && !automatic) {
        setMessage("Masih ada jawaban yang belum tersimpan. Periksa koneksi lalu coba kumpulkan lagi.");
        setSubmitting(false);
        submitLock.current = false;
        return;
      }

      try {
        const endpoint = `/api/student/exams/${encodeURIComponent(examId)}/attempt`;
        const body = JSON.stringify({ action: "submit" });
        const headers = await getExamRequestHeaders(endpoint, "PATCH", body);
        const response = await fetch(endpoint, {
          method: "PATCH",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json", ...headers },
          body,
        });
        const result = await response.json();
        if (!response.ok || !result.success) {
          if (response.status === 423 && result.code === "VIOLATION_PENDING") setReviewState("PENDING");
          if (response.status === 403 && result.code === "VIOLATION_REJECTED") setReviewState("REJECTED");
          throw new Error(result.message ?? "Jawaban gagal dikumpulkan.");
        }
        setRoom((current) =>
          current
            ? { ...current, attempt: { ...current.attempt, status: "GRADED" } }
            : current
        );
        setShowSubmitConfirm(false);
        setMessage(
          unsaved
            ? "Waktu habis. Jawaban yang sudah tersimpan telah dikumpulkan."
            : "Jawaban berhasil dikumpulkan. Hasil menunggu diumumkan guru atau admin."
        );
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Jawaban gagal dikumpulkan.");
        submitLock.current = false;
      } finally {
        setSubmitting(false);
      }
    },
    [examId, room]
  );
  submitRef.current = submitAttempt;

  const remainingSeconds = room
    ? Math.max(
        0,
        Math.ceil(
          (timerAnchor.current?.seconds ?? room.attempt.remainingSeconds) -
            (timerAnchor.current
              ? (timerTick - timerAnchor.current.performanceTime) / 1000
              : 0)
        )
      )
    : 0;

  const requestSubmit = () => {
    const unanswered = room?.exam.questions.filter((item) => !answersRef.current[item.id]) ?? [];
    setHighlightedUnansweredIds(unanswered.map((item) => item.id));
    setSubmitWarningCount(unanswered.length);
    if (unanswered.length > 0) {
      const firstUnansweredIndex = room?.exam.questions.findIndex((item) => item.id === unanswered[0].id) ?? -1;
      if (firstUnansweredIndex >= 0) setCurrentIndex(firstUnansweredIndex);
    }
    setShowSubmitConfirm(true);
  };

  useEffect(() => {
    if (
      room?.attempt.status === "IN_PROGRESS" &&
      !reviewState &&
      remainingSeconds === 0 &&
      !submitLock.current
    ) {
      void submitRef.current(true);
    }
  }, [remainingSeconds, reviewState, room?.attempt.status]);

  if (loading) {
    return (
      <div className="flex min-h-72 items-center justify-center gap-2 text-sm text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin" />
        Membuka ruang ujian…
      </div>
    );
  }

  if (reviewState) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardHeader>
          <Badge className="w-fit" variant={reviewState === "PENDING" ? "warning" : "muted"}>
            <AlertCircle className="mr-1 h-3.5 w-3.5" />{reviewState === "PENDING" ? "Menunggu admin" : "Akses ditolak"}
          </Badge>
          <CardTitle>{reviewState === "PENDING" ? "Ujian dikunci sementara" : "Belum dapat melanjutkan ujian"}</CardTitle>
          <CardDescription>
            {reviewState === "PENDING"
              ? "Terdeteksi ujian dibuka dalam split-screen atau aplikasi ditinggalkan. Tutup aplikasi lain dan minta admin memeriksa pelanggaran."
              : "Admin menolak permintaan melanjutkan ujian. Hubungi admin sekolah untuk tindak lanjut."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {reviewState === "PENDING" && <p role="status" className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><Loader2 className="size-4 animate-spin" />Memeriksa persetujuan. Timer ujian tetap berjalan.</p>}
          <Link href="/siswa/ujian" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50">
            <ArrowLeft className="h-4 w-4" />Kembali ke daftar ujian
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (fatalError || !room) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardContent className="space-y-4 p-6">
          <div className="flex items-start gap-3 text-red-700">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="text-sm">{fatalError ?? "Ruang ujian tidak tersedia."}</p>
          </div>
          <Link href="/siswa/ujian" className="inline-flex items-center gap-2 text-sm font-medium text-[#174a78] hover:underline">
            <ArrowLeft className="h-4 w-4" />
            Kembali ke daftar ujian
          </Link>
        </CardContent>
      </Card>
    );
  }

  const isSubmitted = room.attempt.status !== "IN_PROGRESS";
  if (isSubmitted) {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <Card>
          <CardHeader>
            <Badge className="w-fit" variant="success"><Check className="mr-1 h-3.5 w-3.5" />Terkumpul</Badge>
            <CardTitle>Jawaban sudah dikumpulkan</CardTitle>
            <CardDescription>{room.exam.title} · {room.exam.subjectName}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-slate-600">
              {message ?? "Hasil ujian akan terlihat setelah diumumkan guru atau admin."}
            </p>
            {room.attempt.result && (
              <p className="rounded-lg bg-slate-50 p-3 text-sm font-medium text-slate-800">
                Nilai: {Math.round(room.attempt.result.percentage)} / 100
              </p>
            )}
            <Link href="/siswa/ujian" className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#174a78] px-4 text-sm font-medium text-white hover:bg-[#123d64]">
              <ArrowLeft className="h-4 w-4" />Kembali ke daftar ujian
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const question = room.exam.questions[currentIndex];
  const answeredCount = room.exam.questions.filter((item) => answers[item.id]).length;
  const isLowTime = remainingSeconds <= 5 * 60;

  return (
    <div className="mx-auto max-w-5xl space-y-4 pb-8">
      <header className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="min-w-0">
          <Link href="/siswa/ujian" className="mb-2 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#174a78]">
            <ArrowLeft className="h-3.5 w-3.5" />Daftar ujian
          </Link>
          <h1 className="break-words text-lg font-semibold text-slate-900 sm:text-xl">{room.exam.title}</h1>
          <p className="mt-1 text-sm text-slate-600">{room.exam.subjectName} · {room.exam.teacherName}</p>
        </div>
        <div
          role="timer"
          aria-live="off"
          className={`flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 font-mono text-lg font-semibold tabular-nums ${
            isLowTime
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-slate-200 bg-slate-50 text-slate-900"
          }`}
        >
          <Clock3 className="h-4 w-4" />
          {formatTime(remainingSeconds)}
        </div>
      </header>

      {message && (
        <div
          role={saveState === "error" ? "alert" : "status"}
          className={`rounded-lg border px-3 py-2 text-sm ${
            saveState === "error"
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-slate-200 bg-white text-slate-600"
          }`}
        >
          {message}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_240px]">
        <Card className={highlightedUnansweredIds.includes(question.id) ? "border-red-400 ring-2 ring-red-100" : undefined}>
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardDescription>Soal {currentIndex + 1} dari {room.exam.questions.length}</CardDescription>
                <CardTitle className="mt-1 text-base">Pilihan Ganda</CardTitle>
              </div>
              <Badge variant={answers[question.id] ? "success" : "secondary"}>
                {answers[question.id] ? "Terjawab" : "Belum dijawab"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-5 p-4 sm:p-6">
            <p className="whitespace-pre-wrap break-words text-base leading-7 text-slate-900 sm:text-lg">
              {question.prompt}
            </p>
            <div className="space-y-2.5">
              {question.options.map((option) => {
                const selected = answers[question.id] === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selected}
                    disabled={submitting || remainingSeconds === 0}
                    onClick={() => {
                      setAnswers((current) => {
                        const next = { ...current, [question.id]: option.id };
                        answersRef.current = next;
                        return next;
                      });
                      if (highlightedUnansweredIds.includes(question.id)) {
                        setHighlightedUnansweredIds((current) => current.filter((id) => id !== question.id));
                        setSubmitWarningCount((count) => Math.max(0, count - 1));
                      }
                      queueAnswerSave(question.id, option.id);
                    }}
                    className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors sm:p-4 ${
                      selected
                        ? "border-[#174a78] bg-blue-50 text-slate-900"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${selected ? "border-[#174a78] bg-[#174a78] text-white" : "border-slate-300 bg-white text-slate-600"}`}>
                      {option.label}
                    </span>
                    <span className="whitespace-pre-wrap break-words pt-0.5 text-sm leading-6">{option.content}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCurrentIndex((index) => Math.max(0, index - 1))}
                disabled={currentIndex === 0 || submitting}
              >
                <ArrowLeft className="h-4 w-4" />Sebelumnya
              </Button>
              {currentIndex < room.exam.questions.length - 1 ? (
                <Button type="button" onClick={() => setCurrentIndex((index) => Math.min(room.exam.questions.length - 1, index + 1))} disabled={submitting}>
                  Berikutnya<ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button type="button" onClick={requestSubmit} disabled={submitting}>
                  <Send className="h-4 w-4" />Kumpulkan
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Navigasi soal</CardTitle>
            <CardDescription>{answeredCount} dari {room.exam.questions.length} terjawab</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid w-full grid-cols-4 justify-items-center gap-3 sm:grid-cols-6 lg:grid-cols-4">
              {room.exam.questions.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Soal ${index + 1}${answers[item.id] ? ", sudah dijawab" : ", belum dijawab"}`}
                  aria-current={index === currentIndex ? "step" : undefined}
                  onClick={() => setCurrentIndex(index)}
                  disabled={submitting}
                  className={`flex aspect-square h-14 w-full max-w-14 items-center justify-center rounded-xl border text-base font-medium lg:h-10 lg:max-w-10 ${
                    highlightedUnansweredIds.includes(item.id)
                      ? index === currentIndex
                        ? "border-red-600 bg-red-600 text-white"
                        : "border-red-300 bg-red-50 text-red-800 hover:bg-red-100"
                      : index === currentIndex
                      ? "border-[#174a78] bg-[#174a78] text-white"
                      : answers[item.id]
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {index + 1}
                </button>
              ))}
            </div>
            <p className="flex items-center gap-2 text-xs text-slate-500" role="status">
              {saveState === "saving" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5 text-emerald-700" />}
              {saveState === "saving" ? "Menyimpan jawaban…" : saveState === "error" ? "Ada jawaban yang belum tersimpan" : "Jawaban tersimpan otomatis"}
            </p>
            <Button type="button" variant="outline" className="w-full" onClick={requestSubmit} disabled={submitting}>
              <Send className="h-4 w-4" />Kumpulkan ujian
            </Button>
          </CardContent>
        </Card>
      </div>

      <Dialog open={showSubmitConfirm} onOpenChange={setShowSubmitConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Kumpulkan jawaban?</DialogTitle>
            <DialogDescription className="pt-1 leading-relaxed">
              {submitWarningCount > 0 ? (
                <span className="font-medium text-red-700">
                  Masih ada {submitWarningCount} soal yang belum dijawab. Soal tersebut ditandai merah selama beberapa detik. Kamu tetap bisa mengumpulkan, tetapi jawaban kosong akan tetap kosong.
                </span>
              ) : (
                <>Kamu sudah menjawab {answeredCount} dari {room.exam.questions.length} soal. Setelah dikumpulkan, jawaban tidak bisa diubah.</>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShowSubmitConfirm(false)} disabled={submitting}>
              Lanjut mengerjakan
            </Button>
            <Button type="button" onClick={() => void submitAttempt(false)} disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Ya, kumpulkan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
