"use client";

import { scaledScore } from "@/lib/exam";
import type { Attempt } from "@/lib/progress/progress";
import { useProgress } from "@/lib/progress/use-progress";

type Props = { attempts: Attempt[]; passingScore: number; onShow: (attemptId: string) => void };

export function PastAttempts({ attempts, passingScore, onShow }: Props) {
  if (attempts.length === 0) return null;
  return (
    <section className="mt-16" aria-labelledby="past">
      <h2 id="past" className="text-2xl font-bold">
        Your results
      </h2>
      <ul className="mt-5 divide-y divide-line rounded-lg border border-line bg-surface">
        {attempts.map((attempt) => {
          const scaled = scaledScore(attempt.score, attempt.total);
          const date = new Date(attempt.at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
          return (
            <li key={attempt.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3">
              <div>
                <p className="font-semibold">
                  {scaled} <span className={scaled >= passingScore ? "text-right-answer" : "text-wrong"}>{scaled >= passingScore ? "Pass" : "Not a pass"}</span>
                </p>
                <p className="text-sm text-muted">
                  {attempt.score} of {attempt.total} right, {date}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onShow(attempt.id)}
                className="min-h-11 text-accent underline underline-offset-4"
              >
                See answers<span className="sr-only"> from {date}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The best result on a mock exam card. */
export function BestScore({ examId, passingScore }: { examId: string; passingScore: number }) {
  const attempts = useProgress().attempts.filter((attempt) => attempt.lessonId === examId);
  if (attempts.length === 0) return <>Not taken yet</>;
  const best = Math.max(...attempts.map((attempt) => scaledScore(attempt.score, attempt.total)));
  return (
    <>
      Best score: {best}
      {best >= passingScore && ", a pass"}
    </>
  );
}
