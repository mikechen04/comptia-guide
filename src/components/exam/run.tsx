"use client";

import { useEffect, useRef, useState } from "react";
import { primaryButton, secondaryButton } from "@/components/button";
import { InlineCode } from "@/components/inline-code";
import type { ExamQuestion } from "@/lib/content/schema";
import { clock, isAnswered, questionOrder } from "@/lib/exam";
import type { Draft } from "@/lib/exam-draft";
import { AnswerInput } from "./answer-input";

type Props = {
  questions: ExamQuestion[];
  draft: Draft;
  onChange: (change: Partial<Draft>) => void;
  onFinish: (timeUp: boolean) => void;
};

export function ExamRun({ questions: original, draft, onChange, onFinish }: Props) {
  const questions = questionOrder(original, draft.id);
  const position = Math.min(Math.max(0, draft.position), questions.length);
  const question = questions[position];
  const heading = useRef<HTMLHeadingElement>(null);
  const goTo = (next: number) => onChange({ position: next });

  // Start each question at the top, and let screen readers know that it changed.
  useEffect(() => heading.current?.focus(), [position]);

  return (
    <div className="mt-8">
      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line bg-page py-3">
        <Timer endsAt={draft.endsAt} onTimeUp={() => onFinish(true)} />
        {question && (
          <button type="button" onClick={() => goTo(questions.length)} className="min-h-11 text-accent underline underline-offset-4">
            All questions
          </button>
        )}
      </div>

      {question ? (
        <>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <h2 ref={heading} tabIndex={-1} className="scroll-mt-24 text-muted outline-none">
              Question {position + 1} of {questions.length}
            </h2>
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={draft.flagged.includes(question.id)}
                onChange={(event) =>
                  onChange({
                    flagged: event.target.checked
                      ? [...draft.flagged, question.id]
                      : draft.flagged.filter((id) => id !== question.id),
                  })
                }
                className="size-5 accent-accent"
              />
              Flag for later
            </label>
          </div>
          <p id="prompt" className="mt-3 max-w-3xl text-xl font-semibold wrap-anywhere">
            <InlineCode text={question.prompt} />
          </p>
          <div className="mt-6">
            <AnswerInput
              key={question.id}
              question={question}
              seed={draft.id}
              answer={draft.answers[question.id]}
              onAnswer={(answer) => onChange({ answers: { ...draft.answers, [question.id]: answer } })}
            />
          </div>
          <div className="mt-10 flex flex-wrap justify-between gap-4">
            <button type="button" disabled={position === 0} onClick={() => goTo(position - 1)} className={secondaryButton}>
              Previous
            </button>
            <button type="button" onClick={() => goTo(position + 1)} className={primaryButton}>
              {position + 1 < questions.length ? "Next" : "Review and finish"}
            </button>
          </div>
        </>
      ) : (
        <Overview heading={heading} questions={questions} draft={draft} onOpen={goTo} onFinish={() => onFinish(false)} />
      )}
    </div>
  );
}

function Timer({ endsAt, onTimeUp }: { endsAt: number; onTimeUp: () => void }) {
  const [left, setLeft] = useState(() => endsAt - Date.now());
  const timeUp = useRef(onTimeUp);

  useEffect(() => {
    timeUp.current = onTimeUp;
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const next = endsAt - Date.now();
      setLeft(next);
      if (next <= 0) {
        clearInterval(timer);
        timeUp.current();
      }
    }, 500);
    return () => clearInterval(timer);
  }, [endsAt]);

  const minutes = Math.ceil(left / 60_000);
  const notice = [1, 5, 10].find((limit) => minutes <= limit);

  return (
    <>
      <p className={`text-lg font-semibold tabular-nums ${notice ? "text-wrong" : ""}`}>
        {clock(left)} <span className="font-normal text-muted">left</span>
      </p>
      {/* Only announced at 10, 5 and 1 minutes, not every second. */}
      <p role="status" className="sr-only">
        {notice && `${notice} ${notice === 1 ? "minute" : "minutes"} left`}
      </p>
    </>
  );
}

function Overview({
  heading,
  questions,
  draft,
  onOpen,
  onFinish,
}: {
  heading: React.RefObject<HTMLHeadingElement | null>;
  questions: ExamQuestion[];
  draft: Draft;
  onOpen: (position: number) => void;
  onFinish: () => void;
}) {
  const answered = (question: ExamQuestion) => isAnswered(question, draft.answers[question.id]);
  const blank = questions.filter((question) => !answered(question)).length;

  return (
    <div className="mt-8">
      <h2 ref={heading} tabIndex={-1} className="scroll-mt-24 text-2xl font-bold outline-none">
        All questions
      </h2>
      <p className="mt-2 text-muted">
        {blank > 0 ? `${blank} not answered yet.` : "Every question is answered."}{" "}
        {draft.flagged.length > 0 && `${draft.flagged.length} flagged. `}
        Pick a number to go back to it.
      </p>
      <ol className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-2">
        {questions.map((question, index) => {
          const done = answered(question);
          const flagged = draft.flagged.includes(question.id);
          return (
            <li key={question.id}>
              <button
                type="button"
                onClick={() => onOpen(index)}
                aria-label={`Question ${index + 1}, ${done ? "answered" : "not answered"}${flagged ? ", flagged" : ""}`}
                className={`relative min-h-11 w-full rounded-md border tabular-nums hover:border-accent ${
                  done ? "border-control bg-surface font-semibold" : "border-dashed border-control text-muted"
                }`}
              >
                {index + 1}
                {flagged && (
                  <svg viewBox="0 0 12 12" className="absolute right-1 top-1 size-3 fill-accent" aria-hidden="true">
                    <path d="M2 1h8L7.5 4 10 7H3.5v4H2z" />
                  </svg>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-sm text-muted">A dashed box means not answered. A flag marks the ones you flagged.</p>
      <div className="mt-10 flex flex-wrap items-center gap-4">
        <button type="button" onClick={onFinish} className={primaryButton}>
          Finish and see my score
        </button>
        <p className="text-muted">{blank > 0 && `${blank} blank ${blank === 1 ? "answer" : "answers"} will count as wrong.`}</p>
      </div>
    </div>
  );
}
