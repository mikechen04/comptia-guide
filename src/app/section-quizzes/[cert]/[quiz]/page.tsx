import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { secondaryButton } from "@/components/button";
import { Quiz } from "@/components/lesson/quiz";
import { WithSidebar } from "@/components/lesson/with-sidebar";
import { getCerts, loadSectionQuizzes } from "@/lib/content/load";
import { lessonIdOf } from "@/lib/progress/progress";

type Props = { params: Promise<{ cert: string; quiz: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getCerts().flatMap((cert) => loadSectionQuizzes(cert).map(({ quiz }) => ({ cert: cert.slug, quiz: quiz.slug })));
}

async function findQuiz(params: Props["params"]) {
  const slugs = await params;
  const cert = getCerts().find((c) => c.slug === slugs.cert) ?? notFound();
  const { domain, quiz } = loadSectionQuizzes(cert).find((section) => section.quiz.slug === slugs.quiz) ?? notFound();
  return { cert, domain, quiz };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { cert, domain, quiz } = await findQuiz(params);
  return {
    title: `${domain.title} section quiz, ${cert.title}`,
    description: `${quiz.questions.length} original practice questions on ${domain.title}, with an explanation for every answer.`,
  };
}

export default async function SectionQuizPage({ params }: Props) {
  const { cert, domain, quiz } = await findQuiz(params);
  const quizId = lessonIdOf(cert.slug, quiz.slug);
  const certHref = `/certs/${cert.slug}`;
  const nextLesson = cert.domains
    .slice(cert.domains.indexOf(domain) + 1)
    .flatMap(({ lessons }) => lessons)
    .find((lesson) => lesson.status !== "planned");

  return (
    <WithSidebar cert={cert} currentSlug={quiz.slug}>
      <article key={quizId}>
        <p className="text-muted">
          Section {domain.number} of {cert.title}
        </p>
        <h1 className="mt-1 text-4xl font-bold tracking-tight text-balance">{domain.title} section quiz</h1>
        <p className="mt-3 text-lg text-muted">
          One bigger quiz on every lesson in this section. Afterward, you see which lessons to review.
        </p>
        {quiz.status === "needs-review" && (
          <p className="mt-4 text-sm text-muted">
            <strong className="text-ink">Needs review.</strong> A person hasn&apos;t checked these questions yet, so they
            may have mistakes.
          </p>
        )}
        <Quiz
          lessonId={quizId}
          questions={quiz.questions}
          lessons={domain.lessons.map(({ slug, title }) => ({ slug, title, href: `${certHref}/${slug}` }))}
        />
        <nav aria-label="After this quiz" className="mt-16 flex flex-col gap-3 border-t border-line pt-10 sm:flex-row sm:justify-between">
          <Link href={certHref} className={secondaryButton}>
            All lessons
          </Link>
          {nextLesson && (
            <Link href={`${certHref}/${nextLesson.slug}`} className={secondaryButton}>
              Next lesson: {nextLesson.title}
            </Link>
          )}
        </nav>
      </article>
    </WithSidebar>
  );
}
