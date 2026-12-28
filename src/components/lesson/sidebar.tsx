"use client";

import Link from "next/link";
import { StatusBox } from "@/components/status-box";
import type { Cert } from "@/lib/content/schema";
import { isComplete, lessonIdOf } from "@/lib/progress/progress";
import { useProgress } from "@/lib/progress/use-progress";

export function LessonList({ cert, currentSlug }: { cert: Cert; currentSlug: string }) {
  const progress = useProgress();
  return (
    <nav aria-label="Lessons">
      {cert.domains
        .filter((domain) => domain.lessons.length > 0)
        .map((domain) => (
          <div key={domain.number} className="mb-6">
            <p className="font-semibold">
              {domain.number}. {domain.title}
            </p>
            <ol className="mt-2">
              {domain.lessons.map((lesson) => {
                const done = isComplete(progress, lessonIdOf(cert.slug, lesson.slug));
                const here = lesson.slug === currentSlug;
                const planned = lesson.status === "planned";
                return (
                  <li key={lesson.slug} className="relative flex gap-3 py-2">
                    <StatusBox done={done} label={planned ? "Coming soon" : done ? "Complete" : "Not complete"} />
                    {planned ? (
                      <span className="text-muted">{lesson.title}</span>
                    ) : (
                      <Link
                        href={`/certs/${cert.slug}/${lesson.slug}`}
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
          </div>
        ))}
    </nav>
  );
}
