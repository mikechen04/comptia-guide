"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { secondaryButton } from "@/components/button";
import { ReportMistake } from "@/components/feedback";
import { InlineCode } from "@/components/inline-code";
import type { Exam, ExamQuestion } from "@/lib/content/schema";
import { isAnswered, isPbqExam, isRight, pickedMatches, pickedOptions, pickedOrder, questionOrder, scaledScore, scoreExam } from "@/lib/exam";
import type { Attempt } from "@/lib/progress/progress";
import { SimulationReview } from "./simulation";

/** Objective number to the lessons that teach it. */
export type LessonLinks = Record<string, { title: string; href: string }[]>;

type Props = {
  exam: Exam;
  attempt: Attempt;
  timeUp: boolean;
  domains: { number: number; title: string }[];
  lessons: LessonLinks;
  onClose: () => void;
};

export function ExamResult({ exam, attempt, timeUp, domains, lessons, onClose }: Props) {
  const [showAll, setShowAll] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  const { byDomain } = scoreExam(exam.questions, attempt.answers);
  const scaled = scaledScore(attempt.score, attempt.total);
  const passed = scaled >= exam.passingScore;
  // The same order as during the exam, so the numbers match.
  const numbered = questionOrder(exam.questions, attempt.id).map((question, index) => ({ question, number: index + 1 }));
  const missed = numbered.filter(({ question }) => !isRight(question, attempt.answers[question.id]));
  const listed = showAll ? numbered : missed;

  return (
    <div className="mt-8">
      <div className="rounded-lg border border-line bg-surface p-6">
        <h2 ref={heading} tabIndex={-1} className="text-2xl font-bold outline-none">
          {timeUp && "Time ran out. "}
          {passed ? "You passed." : "Not a pass yet."}
        </h2>
        <p className="mt-3 text-4xl font-bold tabular-nums">
          {scaled} <span className="text-lg font-normal text-muted">out of 900. You need {exam.passingScore}.</span>
        </p>
        <p className="mt-2 text-muted">
          {attempt.score} of {attempt.total} {isPbqExam(exam.questions) && "settings "}right. The score out of 900 is an estimate, because CompTIA doesn&apos;t
          publish how it works out the real one.
        </p>
        <button type="button" onClick={onClose} className={`${secondaryButton} mt-5`}>
          Back to the exam page
        </button>
      </div>

      <section className="mt-14" aria-labelledby="domains">
        <h2 id="domains" className="text-2xl font-bold">
          By exam domain
        </h2>
        <ul className="mt-5 space-y-5">
          {domains.map((domain) => {
            const { score, total } = byDomain.get(domain.number) ?? { score: 0, total: 0 };
            if (total === 0) return null;
            return (
              <li key={domain.number}>
                <p className="flex justify-between gap-4">
                  <span>
                    {domain.number}. {domain.title}
                  </span>
                  <span className="shrink-0 text-muted tabular-nums">
                    {score} of {total}
                  </span>
                </p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-line" aria-hidden="true">
                  <div className="h-full bg-accent" style={{ width: `${(score / total) * 100}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-14" aria-labelledby="answers">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="answers" className="text-2xl font-bold">
            {showAll ? "All answers" : `Questions you missed (${missed.length})`}
          </h2>
          <button type="button" onClick={() => setShowAll(!showAll)} className="min-h-11 text-accent underline underline-offset-4">
            {showAll ? "Show only the ones I missed" : "Show all answers"}
          </button>
        </div>
        <ol className="mt-5 space-y-5">
          {listed.map(({ question, number }) => (
            <li key={question.id} className="rounded-lg border border-line bg-surface p-6">
              <h3 className="font-semibold wrap-anywhere">
                {number}. <InlineCode text={question.prompt} />
              </h3>
              <AnswerReview question={question} answer={attempt.answers[question.id]} />
              <p className="mt-3 text-muted">
                <InlineCode text={question.explanation} />
              </p>
              <p className="mt-3 text-sm text-muted">
                Objective {question.objective}
                {lessons[question.objective]?.map((lesson) => (
                  <span key={lesson.href}>
                    {", "}
                    <Link href={lesson.href} className="text-accent underline underline-offset-4">
                      {lesson.title}
                    </Link>
                  </span>
                ))}
              </p>
              <ReportMistake questionId={question.id} />
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

export function AnswerReview({ question, answer }: { question: ExamQuestion; answer: string | undefined }) {
  const right = isRight(question, answer);

  if (question.type === "match") {
    const picks = pickedMatches(question, answer);
    return (
      <ul className="mt-3 space-y-2">
        {question.pairs.map((pair) => {
          const pick = picks[pair.id];
          return (
            <li key={pair.id}>
              <InlineCode text={pair.left} />: <strong className="text-right-answer">{pair.right}</strong>
              {pick !== pair.right && <span className="text-wrong"> (you picked {pick ?? "nothing"})</span>}
            </li>
          );
        })}
      </ul>
    );
  }

  if (question.type === "simulation") return <SimulationReview question={question} answer={answer} />;

  const items = question.type === "choice" ? question.options : question.steps;
  const rightIds = question.type === "choice" ? question.answers : question.steps.map((step) => step.id);
  const pickedIds = question.type === "choice" ? pickedOptions(answer) : (pickedOrder(answer) ?? []);
  const show = (ids: string[]) => {
    const texts = ids.map((id) => items.find((item) => item.id === id)?.text ?? "");
    if (texts.length === 1) return <InlineCode text={texts[0]!} />;
    const List = question.type === "order" ? "ol" : "ul";
    return (
      <List className={`mt-1 space-y-1 pl-6 ${question.type === "order" ? "list-decimal" : "list-disc"}`}>
        {texts.map((text) => (
          <li key={text}>
            <InlineCode text={text} />
          </li>
        ))}
      </List>
    );
  };

  return (
    <div className="mt-3 space-y-2">
      {!right && (
        <div>
          <strong className="text-wrong">Your answer: </strong>
          {pickedIds.length > 0 ? show(pickedIds) : "Blank"}
          {pickedIds.length > 0 && !isAnswered(question, answer) && ` (pick ${rightIds.length})`}
        </div>
      )}
      <div>
        <strong className="text-right-answer">{right ? "Correct: " : "Correct answer: "}</strong>
        {show(rightIds)}
      </div>
    </div>
  );
}
