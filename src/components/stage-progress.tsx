"use client";

import Link from "next/link";
import { isComplete, isLabComplete, type Progress } from "@/lib/progress/progress";
import { useProgress } from "@/lib/progress/use-progress";
import { primaryButton } from "./button";
import { ProgressBar } from "./progress-bar";

/** A lesson or a lab. Only a lab has steps. */
export type StageItem = { id: string; href: string; title: string; steps?: string[] };

const isDone = (progress: Progress, item: StageItem) =>
  item.steps ? isLabComplete(progress, item.id, item.steps) : isComplete(progress, item.id);

/** A stage's progress, and a button to its first unfinished lesson or lab. */
export function StageProgress({ title, items }: { title: string; items: StageItem[] }) {
  const progress = useProgress();
  const done = items.filter((item) => isDone(progress, item)).length;
  const next = items.find((item) => !isDone(progress, item));
  const kinds = new Set(items.map((item) => (item.steps ? "labs" : "lessons")));

  return (
    <div className="mt-5">
      <ProgressBar label={`${title} progress`} done={done} total={items.length} unit={kinds.size > 1 ? "lessons and labs" : [...kinds].join("")} />
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
        {next ? (
          <>
            <Link href={next.href} className={primaryButton}>
              Continue<span className="sr-only"> {title}</span>
            </Link>
            <p className="text-muted">Next: {next.title}</p>
          </>
        ) : (
          <p className="font-semibold text-accent">Stage complete</p>
        )}
      </div>
    </div>
  );
}
