"use client";

import Link from "next/link";
import { nextUp } from "@/lib/progress/progress";
import { useProgress } from "@/lib/progress/use-progress";
import { missedQuestions, type AnswerKey } from "@/lib/review";
import { primaryButton } from "./button";
import { CertProgress } from "./cert-progress";
import { DomainScores } from "./domain-scores";

export type DashboardCert = {
  slug: string;
  title: string;
  lessons: { id: string; title: string; written: boolean }[];
  domains: { number: number; title: string }[];
  keys: AnswerKey[];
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

  const missed = missedQuestions(progress, certs.flatMap((cert) => cert.keys));
  // Both certs have a "Mock exam 1", so each line names its cert too.
  const missedIn = certs
    .flatMap((cert) => cert.keys.map((key) => ({ key, title: `${cert.title}, ${key.title}` })))
    .map(({ key, title }) => ({ key, title, count: missed.filter(({ quizId }) => quizId === key.id).length }))
    .filter(({ count }) => count > 0);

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
        {missed.length > 0 ? (
          <div className="mt-5 rounded-lg border border-line bg-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-lg font-semibold">
                  {missed.length} {missed.length === 1 ? "question" : "questions"} to practice
                </p>
                <p className="text-muted">Each one comes back until you get it right.</p>
              </div>
              <Link href="/practice" className={primaryButton}>
                Practice
              </Link>
            </div>
            <ul className="mt-5 space-y-1 text-muted">
              {missedIn.map(({ key, title, count }) => (
                <li key={key.id}>
                  {title}: <span className="tabular-nums">{count}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mt-2 text-muted">None right now. Questions you get wrong in a quiz or mock exam show up here.</p>
        )}
      </section>

      <section className="mt-16" aria-labelledby="domains">
        <h2 id="domains" className="text-2xl font-bold">
          Scores by exam domain
        </h2>
        <p className="mt-2 text-muted">
          These use your latest answer to each quiz and mock exam question. Practice doesn&apos;t change them, so they show
          what you know without a second look.
        </p>
        <div className="mt-6 space-y-10">
          {certs.map((cert) => (
            <DomainScores key={cert.slug} certSlug={cert.slug} certTitle={cert.title} domains={cert.domains} keys={cert.keys} />
          ))}
        </div>
      </section>
    </>
  );
}
