"use client";

import { isComplete } from "@/lib/progress/progress";
import { useProgress } from "@/lib/progress/use-progress";
import { ProgressBar } from "./progress-bar";

function useDoneCount(lessonIds: string[]) {
  const progress = useProgress();
  return lessonIds.filter((lessonId) => isComplete(progress, lessonId)).length;
}

export function CertProgress({ certTitle, lessonIds }: { certTitle: string; lessonIds: string[] }) {
  return <ProgressBar label={`${certTitle} progress`} done={useDoneCount(lessonIds)} total={lessonIds.length} />;
}

export function DomainCount({ lessonIds }: { lessonIds: string[] }) {
  const done = useDoneCount(lessonIds);
  return (
    <span className="shrink-0 text-sm text-muted tabular-nums">
      {done} / {lessonIds.length}
      <span className="sr-only"> lessons complete</span>
    </span>
  );
}
