"use client";

import { nextUp } from "@/lib/progress/progress";
import { useProgress } from "@/lib/progress/use-progress";

type Props = { lessonIds: string[]; certLessonIds: string[]; children: React.ReactNode };

/** A collapsible domain. The one with the next lesson to do starts open. */
export function DomainSection({ lessonIds, certLessonIds, children }: Props) {
  const next = nextUp(useProgress(), certLessonIds) ?? certLessonIds[0];
  return (
    <details open={next !== undefined && lessonIds.includes(next)} className="group rounded-lg border border-line bg-surface">
      {children}
    </details>
  );
}
