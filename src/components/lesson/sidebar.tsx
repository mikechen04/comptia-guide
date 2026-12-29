"use client";

import Link from "next/link";
import { StatusBox } from "@/components/status-box";
import { isComplete, lessonIdOf } from "@/lib/progress/progress";
import { useProgress } from "@/lib/progress/use-progress";

type Props = {
  certSlug: string;
  domains: { number: number; title: string; lessons: { slug: string; title: string; planned: boolean }[] }[];
  currentSlug: string;
};

/** Every lesson in the cert, with the current domain open. */
export function LessonList({ certSlug, domains, currentSlug }: Props) {
  const progress = useProgress();
  return (
    <nav aria-label="Lessons" className="space-y-4">
      {domains.map((domain) => (
        <details key={domain.number} open={domain.lessons.some((lesson) => lesson.slug === currentSlug)}>
          <summary className="py-1 font-semibold">
            {domain.number}. {domain.title}
          </summary>
          <ol className="mt-1">
            {domain.lessons.map((lesson) => {
              const done = isComplete(progress, lessonIdOf(certSlug, lesson.slug));
              const here = lesson.slug === currentSlug;
              return (
                <li key={lesson.slug} className="relative flex gap-3 py-2">
                  <StatusBox done={done} label={lesson.planned ? "Coming soon" : done ? "Complete" : "Not complete"} />
                  {lesson.planned ? (
                    <span className="text-muted">{lesson.title}</span>
                  ) : (
                    <Link
                      href={`/certs/${certSlug}/${lesson.slug}`}
                      aria-current={here ? "page" : undefined}
                      className={`after:absolute after:inset-0 ${here ? "font-semibold text-accent" : "text-muted hover:text-ink"}`}
                    >
                      {lesson.title}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </details>
      ))}
    </nav>
  );
}
