import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReportMistake } from "@/components/feedback";
import { Learn } from "@/components/lesson/learn";
import { LessonEnd } from "@/components/lesson/lesson-end";
import { Quiz } from "@/components/lesson/quiz";
import { HandsOn } from "@/components/lesson/task";
import { LabLinks } from "@/components/lab/lab-links";
import { WithSidebar } from "@/components/lesson/with-sidebar";
import { getCerts, getRoadmap, loadLessonContent, loadSectionQuizzes } from "@/lib/content/load";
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
  const target = (to?: LessonMeta) => to && { href: `${certHref}/${to.slug}`, title: to.title };
  // The last lesson of a section leads to the section quiz, and the quiz leads to the next section.
  const section = loadSectionQuizzes(cert).find(({ domain }) => domain.lessons.filter(written).at(-1)?.slug === lesson.slug);
  const sectionQuiz = section && {
    href: `/section-quizzes/${cert.slug}/${section.quiz.slug}`,
    title: section.domain.title,
    label: "Section quiz",
  };

  return (
    <WithSidebar cert={cert} currentSlug={lesson.slug}>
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
        <LabLinks labs={getRoadmap().flatMap((stage) => stage.labs).filter((lab) => lab.lessons.includes(lessonId))} />
        <LessonEnd lessonId={lessonId} certHref={certHref} previous={target(previous)} next={sectionQuiz ?? target(next)} />
        <div className="mt-8">
          <ReportMistake />
        </div>
      </article>
    </WithSidebar>
  );
}
