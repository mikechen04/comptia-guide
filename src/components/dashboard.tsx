"use client";

import Link from "next/link";
import type { Question } from "@/lib/content/schema";
import { missedQuestions, nextUp } from "@/lib/progress/progress";
import { useProgress } from "@/lib/progress/use-progress";
import { primaryButton } from "./button";
import { CertProgress } from "./cert-progress";

export type DashboardCert = {
  slug: string;
  title: string;
  lessons: { id: string; title: string; written: boolean; questions: Question[] }[];
};

export function Dashboard({ certs }: { certs: DashboardCert[] }) {
  const progress = useProgress();
  const lessons = certs.flatMap((cert) => cert.lessons).filter((lesson) => lesson.written);

  // Continue in the cert that was open last, or the first one for a new visitor.
  const last = progress.lastLesson?.lessonId;
  const activeCert = certs.find((cert) => cert.lessons.some((lesson) => lesson.id === last)) ?? certs[0];
  const activeIds = activeCert?.lessons.filter((lesson) => lesson.written).map((lesson) => lesson.id) ?? [];
  const upNext = lessons.find((lesson) => lesson.id === nextUp(progress, activeIds));

  const missed = lessons.flatMap((lesson) =>
    missedQuestions(progress, lesson.id, lesson.questions).map(({ questionId, picked }) => {
      const question = lesson.questions.find((q) => q.id === questionId);
      return { lesson, question, picked: question?.options.find((option) => option.id === picked) };
    }),
  );

  return (
    <>
      <section className="mt-10" aria-labelledby="continue">
        <h2 id="continue" className="text-2xl font-bold">
          {last ? "Continue where you left off" : "Start here"}
        </h2>
        {upNext ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-surface p-6">
            <div>
              <p className="text-lg font-semibold">{upNext.title}</p>
              <p className="text-muted">{activeCert?.title}</p>
            </div>
            <Link href={`/certs/${upNext.id}`} className={primaryButton}>
              {last ? "Continue" : "Start"}
            </Link>
          </div>
        ) : (
          <p className="mt-3 text-muted">You finished every lesson thatYou finished every lesson in {activeCert?.title}.apos;s ready in {activeCert?.title}.</p>
        )}
      </section>

      <section className="mt-16" aria-labelledby="progress">
        <h2 id="progress" className="text-2xl font-bold">
          Progress
        </h2>
        <ul className="mt-5 space-y-8">
          {certs.map((cert) => (
            <li key={cert.slug}>
              <h3 className="font-semibold">
                <Link href={`/certs/${cert.slug}`} className="hover:text-accent">
                  {cert.title}
                </Link>
              </h3>
              <CertProgress certTitle={cert.title} lessonIds={cert.lessons.map((lesson) => lesson.id)} />
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16" aria-labelledby="missed">
        <h2 id="missed" className="text-2xl font-bold">
          Missed questions
        </h2>
        <p className="mt-2 text-muted">
          {missed.length > 0
            ? "Get a question right on your next try and it leaves this list."
            : "None right now. Questions you get wrong in a quiz show up here."}
        </p>
        <ul className="mt-6 space-y-5">
          {missed.map(({ lesson, question, picked }) => {
            const right = question?.options.find((option) => option.id === question.answer);
            if (!question || !right) return null;
            return (
              <li key={`${lesson.id}/${question.id}`} className="rounded-lg border border-line bg-surface p-6">
                <h3 className="font-semibold">{question.prompt}</h3>
                <dl className="mt-3 space-y-2">
                  {picked && (
                    <div>
                      <dt className="inline font-semibold text-wrong">Your answer: </dt>
                      <dd className="inline">{picked.text}</dd>
                    </div>
                  )}
                  <div>
                    <dt className="inline font-semibold text-accent">Correct answer: </dt>
                    <dd className="inline">{right.text}</dd>
                  </div>
                </dl>
                <p className="mt-2 text-muted">{right.explanation}</p>
                <Link href={`/certs/${lesson.id}#quiz`} className="mt-4 inline-block text-accent underline underline-offset-4">
                  Retake the {lesson.title} quiz
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
