"use client";

import { useEffect, useRef } from "react";
import { nextUp } from "@/lib/progress/progress";
import { useProgress } from "@/lib/progress/use-progress";

type Props = { id: string; lessonIds: string[]; certLessonIds: string[]; children: React.ReactNode };

/** A collapsible domain. The one with the next lesson to do starts open, and so does one that a link points to. */
export function DomainSection({ id, lessonIds, certLessonIds, children }: Props) {
  const next = nextUp(useProgress(), certLessonIds) ?? certLessonIds[0];
  const open = next !== undefined && lessonIds.includes(next);
  const details = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (window.location.hash === `#${id}` && details.current) details.current.open = true;
  }, [id, open]);

  return (
    <details ref={details} id={id} open={open} className="group scroll-mt-6 rounded-lg border border-line bg-surface">
      {children}
    </details>
  );
}
