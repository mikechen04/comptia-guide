import Link from "next/link";
import type { LessonMeta } from "@/lib/content/schema";

type Props = { certSlug: string; lesson: LessonMeta; done: boolean };

/** One stop on the roadmap: a status box on a vertical line, then the lesson. */
export function LessonRow({ certSlug, lesson, done }: Props) {
  const planned = lesson.status === "planned";
  const label = planned ? "Coming soon" : done ? "Complete" : "Not complete";

  return (
    <li className="group/row relative flex gap-4 py-3">
      <span
        aria-hidden="true"
        className="absolute bottom-0 left-2.5 top-0 w-px -translate-x-1/2 bg-line group-first/row:top-6 group-last/row:bottom-auto group-last/row:h-6 group-only/row:hidden"
      />
      <span
        role="img"
        aria-label={label}
        className={`relative mt-0.5 grid size-5 shrink-0 place-items-center rounded border-2 ${
          done ? "border-accent bg-accent text-on-accent" : "border-control bg-surface"
        }`}
      >
        {done && (
          <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m3 8.5 3.5 3.5L13 4.5" />
          </svg>
        )}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold">
          {planned ? (
            lesson.title
          ) : (
            // The link covers the whole row, so it is easy to tap.
            <Link href={`/certs/${certSlug}/${lesson.slug}`} className="after:absolute after:inset-0 hover:text-accent">
              {lesson.title}
            </Link>
          )}
        </h3>
        <p className="mt-0.5 text-muted">{lesson.summary}</p>
        <p className="mt-1 text-sm text-muted">
          Objective {lesson.objective}
          {planned && " · Coming soon"}
        </p>
      </div>
    </li>
  );
}
