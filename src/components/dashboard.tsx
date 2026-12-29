"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Question } from "@/lib/content/schema";
import { loadQuestions } from "@/lib/load-questions";
import { missedQuestions, nextUp } from "@/lib/progress/progress";
import { useProgress } from "@/lib/progress/use-progress";
import { primaryButton } from "./button";
import { CertProgress } from "./cert-progress";
import { InlineCode } from "./inline-code";

type AnswerKey = { id: string; answer: string }[];

export type DashboardCert = {
  slug: string;
  title: string;
  lessons: { id: string; title: string; written: boolean; answers: AnswerKey }[];
  sectionQuizzes: { id: string; title: string; answers: AnswerKey }[];
};

export function Dashboard({ certs }: { certs: DashboardCert[] }) {
  const progress = useProgress();
  const lessons = certs.flatMap((cert) => cert.lessons).filter((lesson) => lesson.written);

  // Continue in the cert that was open last, or the first one for a new visitor.
  // Once that one is finished, move on to a cert that isn't.
  const last = progress.lastLesson?.lessonId;
  const lastCert = certs.find((cert) => cert.lessons.some((lesson) => lesson.id === last)) ?? certs[0];
  const nextIn = (cert?: DashboardCert) =>
    nextUp(progress, cert?.lessons.filter((lesson) => lesson.written).map((lesson) => lesson.id) ?? []);
  const activeCert = [lastCert, ...certs].find(nextIn);
  const upNext = lessons.find((lesson) => lesson.id === nextIn(activeCert));

  const quizzes = [
    ...lessons.map((lesson) => ({ ...lesson, href: `/certs/${lesson.id}#quiz` })),
    ...certs.flatMap((cert) => cert.sectionQuizzes).map((quiz) => ({ ...quiz, href: `/section-quizzes/${quiz.id}` })),
  ];
  const missed = quizzes
    .map((quiz) => ({ quiz, questions: missedQuestions(progress, quiz.id, quiz.answers) }))
    .filter(({ questions }) => questions.length > 0);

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
          <p className="mt-3 text-muted">You finished every lesson that&apos;s ready.</p>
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
          {missed.map(({ quiz, questions }) => (
            <MissedInQuiz key={quiz.id} quizId={quiz.id} title={quiz.title} href={quiz.href} missed={questions} />
          ))}
        </ul>
      </section>
    </>
  );
}

type MissedProps = { quizId: string; title: string; href: string; missed: { questionId: string; picked: string }[] };

function MissedInQuiz({ quizId, title, href, missed }: MissedProps) {
  const [questions, setQuestions] = useState<Question[] | "failed" | null>(null);

  useEffect(() => {
    let current = true;
    loadQuestions(quizId).then(
      (loaded) => current && setQuestions(loaded),
      () => current && setQuestions("failed"),
    );
    return () => {
      current = false;
    };
  }, [quizId]);

  const retake = (
    <Link href={href} className="mt-4 inline-block text-accent underline underline-offset-4">
      Retake the {title} quiz
    </Link>
  );

  if (!questions || questions === "failed") {
    return (
      <li className="rounded-lg border border-line bg-surface p-6">
        <p className="text-muted">
          {questions ? `${missed.length} to review in ${title}. The questions didn't load.` : "Loading questions…"}
        </p>
        {questions && retake}
      </li>
    );
  }
  return missed.map(({ questionId, picked }) => {
    const question = questions.find((q) => q.id === questionId);
    const right = question?.options.find((option) => option.id === question.answer);
    const wrong = question?.options.find((option) => option.id === picked);
    if (!question || !right) return null;
    return (
      <li key={questionId} className="rounded-lg border border-line bg-surface p-6">
        <h3 className="font-semibold">
          <InlineCode text={question.prompt} />
        </h3>
        <dl className="mt-3 space-y-2">
          {wrong && (
            <div>
              <dt className="inline font-semibold text-wrong">Your answer: </dt>
              <dd className="inline">
                <InlineCode text={wrong.text} />
              </dd>
            </div>
          )}
          <div>
            <dt className="inline font-semibold text-right-answer">Correct answer: </dt>
            <dd className="inline">
              <InlineCode text={right.text} />
            </dd>
          </div>
        </dl>
        <p className="mt-2 text-muted">
          <InlineCode text={right.explanation} />
        </p>
        {retake}
      </li>
    );
  });
}
