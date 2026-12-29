import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ReportMistake } from "@/components/feedback";
import { Learn } from "@/components/lesson/learn";
import { LessonEnd } from "@/components/lesson/lesson-end";
import { Quiz } from "@/components/lesson/quiz";
import { LessonList } from "@/components/lesson/sidebar";
import { HandsOn } from "@/components/lesson/task";
import { getCerts, loadLessonContent } from "@/lib/content/load";
import { renderMdx } from "@/lib/content/mdx";
import type { LessonMeta } from "@/lib/content/schema";
import { lessonIdOf } from "@/lib/progress/progress";

type Props = { params: Promise<{ cert: string; lesson: string }> };

export const dynamicParams = false;

const written = (lesson: LessonMeta) => lesson.status !== "planned";

export function generateStaticParams() {
  return getCerts().flatMap((cert) => cert.lessons.filter(written).map((lesson) => ({ cert: cert.slug, lesson: lesson.slug })));
}

async function findLesson(params: Props["params"]) {
  const slugs = await params;
  const cert = getCerts().find((c) => c.slug === slugs.cert) ?? notFound();
  const lessons = cert.lessons.filter(written);
  const index = lessons.findIndex((lesson) => lesson.slug === slugs.lesson);
  const lesson = lessons[index] ?? notFound();
  return { cert, lesson, previous: lessons[index - 1], next: lessons[index + 1] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { cert, lesson } = await findLesson(params);
  return { title: `${lesson.title}, ${cert.title}`, description: lesson.summary };
}

export default async function LessonPage({ params }: Props) {
  const { cert, lesson, previous, next } = await findLesson(params);
  const { body, quiz, task } = loadLessonContent(cert.slug, lesson.slug);
  const lessonId = lessonIdOf(cert.slug, lesson.slug);
  const certHref = `/certs/${cert.slug}`;
  // Only what the lesson list shows, so each page doesn't carry the details of every lesson.
  const outline = cert.domains
    .filter((domain) => domain.lessons.length > 0)
    .map(({ number, title, lessons }) => ({
      number,
      title,
      lessons: lessons.map(({ slug, title, status }) => ({ slug, title, planned: status === "planned" })),
    }));
  const target = (to?: LessonMeta) => to && { href: `${certHref}/${to.slug}`, title: to.title };

  return (
    <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14">
      <aside className="mb-10 lg:mb-0">
        <Link href={certHref} className="text-sm text-accent underline underline-offset-4">
          {cert.title}
        </Link>
        <details className="mt-4 rounded-lg border border-line bg-surface p-4 lg:hidden">
          <summary className="font-semibold">All lessons</summary>
          <div className="mt-4">
            <LessonList certSlug={cert.slug} domains={outline} currentSlug={lesson.slug} />
          </div>
        </details>
        <div className="sticky top-6 mt-5 hidden max-h-[calc(100dvh-3rem)] overflow-y-auto lg:block">
          <LessonList certSlug={cert.slug} domains={outline} currentSlug={lesson.slug} />
        </div>
      </aside>

      {/* The key gives each lesson a fresh quiz and task when moving between lessons. */}
      <article key={lessonId}>
        <p className="text-muted">Objective {lesson.objective}</p>
        <h1 className="mt-1 text-4xl font-bold tracking-tight text-balance">{lesson.title}</h1>
        <p className="mt-3 text-lg text-muted">{lesson.summary}</p>
        {lesson.status === "needs-review" && (
          <p className="mt-4 text-sm text-muted">
            <strong className="text-ink">Needs review.</strong> A person hasn&apos;t checked this lesson yet, so it may
            have mistakes.
          </p>
        )}
        <Learn videos={lesson.videos}>{await renderMdx(body)}</Learn>
        <Quiz lessonId={lessonId} questions={quiz.questions} />
        <HandsOn lessonId={lessonId} task={task} />
        <LessonEnd lessonId={lessonId} certHref={certHref} previous={target(previous)} next={target(next)} />
        <div className="mt-8">
          <ReportMistake />
        </div>
      </article>
    </div>
  );
}
