"use client";

import Link from "next/link";
import { useEffect } from "react";
import { primaryButton, secondaryButton } from "@/components/button";
import { isComplete } from "@/lib/progress/progress";
import { updateProgress } from "@/lib/progress/store";
import { useProgress } from "@/lib/progress/use-progress";

type Target = { href: string; title: string };
type Props = { lessonId: string; certHref: string; previous?: Target; next?: Target };

/** What's left to do, then the previous and next lessons. */
export function LessonEnd({ lessonId, certHref, previous, next }: Props) {
  const progress = useProgress();
  const done = isComplete(progress, lessonId);
  const lesson = progress.lessons[lessonId];
  const left = [!lesson?.quizPassedAt && "pass the quiz", !lesson?.taskDoneAt && "finish the hands-on task"].filter(Boolean);

  useEffect(() => {
    updateProgress((saved) => ({ ...saved, lastLesson: { lessonId, at: new Date().toISOString() } }));
  }, [lessonId]);

  return (
    <div className="mt-16 border-t border-line pt-10">
      <div aria-live="polite">
        {done ? (
          <p className="text-xl font-bold text-accent">Lesson complete</p>
        ) : (
          <p className="text-muted">To complete this lesson, {left.join(" and ")}.</p>
        )}
      </div>
      <nav aria-label="Previous and next lesson" className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-between">
        {previous ? (
          <Link href={previous.href} className={secondaryButton}>
            Previous: {previous.title}
          </Link>
        ) : (
          <Link href={certHref} className={secondaryButton}>
            All lessons
          </Link>
        )}
        {next ? (
          <Link href={next.href} className={done ? primaryButton : secondaryButton}>
            Next lesson: {next.title}
          </Link>
        ) : (
          <Link href={certHref} className={done ? primaryButton : secondaryButton}>
            Back to all lessons
          </Link>
        )}
      </nav>
    </div>
  );
}
