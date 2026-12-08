"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ExamReviewAnswer, ExamReviewQuestion } from "@/types/exam-results";

const WINDOW_SIZE = 10;
const ESTIMATED_ROW_HEIGHT = 260;

interface Props {
  attemptId: string;
  questions: ExamReviewQuestion[];
  answers: ExamReviewAnswer[];
  working: boolean;
  onCorrect: (attemptId: string, answerId: string, isCorrect: boolean) => void;
}

export function VirtualizedQuestionReview({ attemptId, questions, answers, working, onCorrect }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const firstVisibleIndexRef = useRef(0);
  const frameRef = useRef<number | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const rowHeightsRef = useRef(questions.map(() => ESTIMATED_ROW_HEIGHT));
  const [rowHeights, setRowHeights] = useState(rowHeightsRef.current);

  const offsets = useMemo(() => {
    const result = [0];
    for (const height of rowHeights) result.push(result[result.length - 1] + height);
    return result;
  }, [rowHeights]);

  let firstVisibleIndex = 0;
  while (firstVisibleIndex < questions.length - 1 && offsets[firstVisibleIndex + 1] <= scrollTop) {
    firstVisibleIndex += 1;
  }
  firstVisibleIndexRef.current = firstVisibleIndex;
  const startIndex = Math.max(0, firstVisibleIndex - 1);
  const endIndex = Math.min(questions.length, startIndex + WINDOW_SIZE);

  const answerByQuestionId = useMemo(() => new Map(answers.map((answer) => [answer.questionId, answer])), [answers]);

  const measureRow = useCallback((index: number, height: number) => {
    const current = rowHeightsRef.current;
    const previousHeight = current[index] ?? ESTIMATED_ROW_HEIGHT;
    if (Math.abs(previousHeight - height) < 1) return;
    const next = current.slice();
    next[index] = height;
    rowHeightsRef.current = next;
    setRowHeights(next);
    if (index < firstVisibleIndexRef.current && scrollRef.current) {
      scrollRef.current.scrollTop += height - previousHeight;
      setScrollTop(scrollRef.current.scrollTop);
    }
  }, []);

  function handleScroll() {
    const element = scrollRef.current;
    if (!element || frameRef.current !== null) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null;
      setScrollTop(element.scrollTop);
    });
  }

  useEffect(() => () => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
  }, []);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Soal {questions.length ? `${startIndex + 1}–${endIndex}` : "0"} dari {questions.length}</span>
        <span>Jawaban tersimpan saat dikoreksi</span>
      </div>
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="max-h-[58vh] overflow-y-auto overscroll-contain rounded-lg border border-slate-200 bg-white px-3"
        aria-label="Daftar soal dan jawaban siswa"
      >
        <div aria-hidden="true" style={{ height: offsets[startIndex] }} />
        {questions.slice(startIndex, endIndex).map((question, visibleIndex) => {
          const index = startIndex + visibleIndex;
          const answer = answerByQuestionId.get(question.id);
          const selectedOption = question.options.find((option) => option.id === answer?.selectedOptionId);
          const keyOption = question.options.find((option) => option.isCorrect);
          const effectiveCorrect = answer?.isCorrect ?? selectedOption?.isCorrect ?? false;

          return <MeasuredQuestion key={question.id} index={index} onMeasure={measureRow}>
            <article className="rounded-lg border border-slate-200 p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">Soal {index + 1} · {question.points} poin</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm font-medium leading-6 text-slate-900">{question.prompt}</p>
                </div>
                <Badge variant={answer ? (effectiveCorrect ? "success" : "warning") : "outline"}>
                  {answer ? (effectiveCorrect ? "Benar" : "Salah") : "Kosong"}
                </Badge>
              </div>
              <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <div className="rounded-md bg-slate-50 p-2">
                  <p className="text-[11px] text-slate-500">Jawaban siswa</p>
                  <p className="mt-0.5 text-slate-800">{selectedOption ? `${selectedOption.label}. ${selectedOption.content}` : "Tidak menjawab"}</p>
                </div>
                <div className="rounded-md bg-emerald-50 p-2">
                  <p className="text-[11px] text-emerald-700">Kunci jawaban</p>
                  <p className="mt-0.5 text-slate-800">{keyOption ? `${keyOption.label}. ${keyOption.content}` : "Belum diatur"}</p>
                </div>
              </div>
              {answer && selectedOption && question.type === "MULTIPLE_CHOICE" && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">{answer.gradedByTeacher ? "Koreksi guru/admin" : "Penilaian otomatis"} · {answer.pointsEarned ?? (effectiveCorrect ? question.points : 0)} poin</span>
                  <div className="flex gap-2">
                    <Button size="sm" variant={effectiveCorrect ? "secondary" : "outline"} disabled={working || effectiveCorrect} onClick={() => onCorrect(attemptId, answer.id, true)}><Check className="h-3.5 w-3.5" />Tandai benar</Button>
                    <Button size="sm" variant={!effectiveCorrect ? "secondary" : "outline"} disabled={working || !effectiveCorrect} onClick={() => onCorrect(attemptId, answer.id, false)}>Tandai salah</Button>
                  </div>
                </div>
              )}
              {question.type !== "MULTIPLE_CHOICE" && <p className="mt-2 text-xs text-amber-800">Koreksi tipe soal ini belum tersedia.</p>}
            </article>
          </MeasuredQuestion>;
        })}
        <div aria-hidden="true" style={{ height: Math.max(0, offsets[questions.length] - offsets[endIndex]) }} />
      </div>
    </div>
  );
}

function MeasuredQuestion({ index, onMeasure, children }: { index: number; onMeasure: (index: number, height: number) => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => onMeasure(index, element.getBoundingClientRect().height);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [index, onMeasure]);

  return <div ref={ref} className="pb-3">{children}</div>;
}
