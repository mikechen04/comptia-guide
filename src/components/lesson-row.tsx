"use client";

import Link from "next/link";
import type { LabMeta, LessonMeta } from "@/lib/content/schema";
import { hasPassedQuiz, isComplete, isLabComplete, labIdOf, lessonIdOf } from "@/lib/progress/progress";
import { useProgress } from "@/lib/progress/use-progress";
import { StatusBox } from "./status-box";

type Props = { certSlug: string; lesson: LessonMeta };

export function LessonRow({ certSlug, lesson }: Props) {
  const done = isComplete(useProgress(), lessonIdOf(certSlug, lesson.slug));
  const planned = lesson.status === "planned";
  return (
    <Row
      done={done}
      label={planned ? "Coming soon" : done ? "Complete" : "Not complete"}
      title={lesson.title}
      href={planned ? undefined : `/certs/${certSlug}/${lesson.slug}`}
      summary={lesson.summary}
      note={`Objective ${lesson.objective}${planned ? " · Coming soon" : ""}`}
    />
  );
}

/** The last stop of a section. */
export function SectionQuizRow({ quizId, questionCount }: { quizId: string; questionCount: number }) {
  const passed = hasPassedQuiz(useProgress(), quizId);
  return (
    <Row
      done={passed}
      label={passed ? "Passed" : "Not passed"}
      title="Section quiz"
      href={`/section-quizzes/${quizId}`}
      summary="Check what you remember from every lesson in this section."
      note={`${questionCount} questions`}
    />
  );
}

export function LabRow({ lab }: { lab: Pick<LabMeta, "slug" | "title" | "summary" | "minutes"> & { steps: string[] } }) {
  const done = isLabComplete(useProgress(), labIdOf(lab.slug), lab.steps);
  return (
    <Row
      done={done}
      label={done ? "Complete" : "Not complete"}
      title={lab.title}
      href={`/roadmap/${lab.slug}`}
      summary={lab.summary}
      note={`Lab · About ${lab.minutes} minutes`}
    />
  );
}

type RowProps = { done: boolean; label: string; title: string; href?: string; summary: string; note: string };

/** One stop on the roadmap: a status box on a vertical line, then the details. */
function Row({ done, label, title, href, summary, note }: RowProps) {
  return (
    <li className="group/row relative flex gap-4 py-3">
      <span
        aria-hidden="true"
        className="absolute bottom-0 left-2.5 top-0 w-px -translate-x-1/2 bg-line group-first/row:top-6 group-last/row:bottom-auto group-last/row:h-6 group-only/row:hidden"
      />
      <span className="mt-0.5">
        <StatusBox done={done} label={label} />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold">
          {href ? (
            // The link covers the whole row, so it is easy to tap.
            <Link href={href} className="after:absolute after:inset-0 hover:text-accent">
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        <p className="mt-0.5 text-muted">{summary}</p>
        <p className="mt-1 text-sm text-muted">{note}</p>
      </div>
    </li>
  );
}
