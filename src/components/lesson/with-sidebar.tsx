import Link from "next/link";
import { loadSectionQuizzes } from "@/lib/content/load";
import type { Cert } from "@/lib/content/schema";
import { LessonList } from "./sidebar";

/** Puts the cert's lesson list beside a lesson or a section quiz. */
export function WithSidebar({ cert, currentSlug, children }: { cert: Cert; currentSlug: string; children: React.ReactNode }) {
  const quizzes = new Map(loadSectionQuizzes(cert).map(({ domain, quiz }) => [domain.number, quiz.slug]));
  // Only what the lesson list shows, so each page doesn't carry the details of every lesson.
  const outline = cert.domains
    .filter((domain) => domain.lessons.length > 0)
    .map(({ number, title, lessons }) => ({
      number,
      title,
      lessons: lessons.map(({ slug, title, status }) => ({ slug, title, planned: status === "planned" })),
      quizSlug: quizzes.get(number),
    }));

  return (
    <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14">
      <aside className="mb-10 lg:mb-0">
        <Link href={`/certs/${cert.slug}`} className="text-sm text-accent underline underline-offset-4">
          {cert.title}
        </Link>
        <details className="mt-4 rounded-lg border border-line bg-surface p-4 lg:hidden">
          <summary className="font-semibold">All lessons</summary>
          <div className="mt-4">
            <LessonList certSlug={cert.slug} domains={outline} currentSlug={currentSlug} />
          </div>
        </details>
        <div className="sticky top-6 mt-5 hidden max-h-[calc(100dvh-3rem)] overflow-y-auto lg:block">
          <LessonList certSlug={cert.slug} domains={outline} currentSlug={currentSlug} />
        </div>
      </aside>
      {children}
    </div>
  );
}
