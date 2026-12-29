"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { primaryButton, secondaryButton } from "@/components/button";
import { ReportMistake } from "@/components/feedback";
import { InlineCode } from "@/components/inline-code";
import type { Question } from "@/lib/content/schema";
import { newId } from "@/lib/new-id";
import { addAttempt } from "@/lib/progress/progress";
import { updateProgress } from "@/lib/progress/store";
import { useProgress } from "@/lib/progress/use-progress";
import { scoreQuiz, type Answers, type QuizResult } from "@/lib/quiz";
import { mixUp } from "@/lib/task";
import { Section } from "./section";

type Props = {
  /** A lesson's id, or a section quiz's. */
  lessonId: string;
  questions: Question[];
  /** For a section quiz: the lessons its questions come from, to suggest what to review. */
  lessons?: { slug: string; title: string; href: string }[];
};

export function Quiz({ lessonId, questions: original, lessons = [] }: Props) {
  const passed = Boolean(useProgress().lessons[lessonId]?.quizPassedAt);
  const [questions, setQuestions] = useState(original);
  const [answers, setAnswers] = useState<Answers>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [warning, setWarning] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const toReview = lessons
    .map((lesson) => ({
      ...lesson,
      missed: questions.filter((question) => question.lesson === lesson.slug && answers[question.id] !== question.answer).length,
    }))
    .filter(({ missed }) => missed > 0);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const missing = questions.filter((question) => !answers[question.id]);
    if (missing[0]) {
      setWarning(`Answer every question first. ${missing.length} left.`);
      form.current?.querySelector<HTMLInputElement>(`input[name="${missing[0].id}"]`)?.focus();
      return;
    }
    const scored = scoreQuiz(questions, answers);
    setWarning("");
    setResult(scored);
    const attempt = {
      id: newId(),
      lessonId,
      at: new Date().toISOString(),
      score: scored.score,
      total: scored.total,
      answers,
    };
    updateProgress((progress) => addAttempt(progress, attempt, scored.passed));
    document.getElementById("quiz")?.focus();
  }

  function retry() {
    // Move the options around, so a retry isn't about remembering positions.
    setQuestions(questions.map((question) => ({ ...question, options: mixUp(question.options) })));
    setAnswers({});
    setResult(null);
    document.getElementById("quiz")?.focus();
  }

  return (
    <Section id="quiz" title="Quiz" doneText={passed && "Passed"}>
      <div aria-live="polite">
        {result ? (
          <div className="mt-5 rounded-lg border border-line bg-surface p-5">
            <p className="text-xl font-bold">
              {result.score} out of {result.total}. {result.passed ? "You passed." : "Not a pass yet."}
            </p>
            <p className="mt-1 text-muted">
              {result.passed
                ? "Read why each answer is right or wrong below."
                : "You need 80%. Read the explanations below, then try again."}
            </p>
            {toReview.length > 0 && (
              <>
                <p className="mt-4 font-semibold">Lessons to review</p>
                <ul className="mt-1">
                  {toReview.map(({ slug, title, href, missed }) => (
                    <li key={slug} className="py-1.5">
                      <Link href={href} className="text-accent underline underline-offset-4">
                        {title}
                      </Link>{" "}
                      <span className="text-muted">({missed} missed)</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        ) : (
          <p className="mt-2 text-muted">
            {questions.length} questions. You need 80% to pass, and you can retry as often as you like.
          </p>
        )}
      </div>

      <form ref={form} onSubmit={submit} noValidate>
        <ol className="mt-8 space-y-10">
          {questions.map((question, index) => (
            <li key={question.id}>
              <fieldset className="min-w-0" disabled={result !== null}>
                <legend className="text-lg font-semibold wrap-anywhere">
                  {index + 1}. <InlineCode text={question.prompt} />
                </legend>
                <div className="mt-4 space-y-2.5">
                  {question.options.map((option) => (
                    <Option
                      key={option.id}
                      name={question.id}
                      option={option}
                      picked={answers[question.id] === option.id}
                      right={question.answer === option.id}
                      graded={result !== null}
                      onPick={() => setAnswers((all) => ({ ...all, [question.id]: option.id }))}
                    />
                  ))}
                </div>
              </fieldset>
              {result && (
                <div className="mt-2">
                  <ReportMistake questionId={question.id} />
                </div>
              )}
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          {result ? (
            // The key stops React from reusing the submit button, which would send the form again.
            <button key="retry" type="button" onClick={retry} className={result.passed ? secondaryButton : primaryButton}>
              Try again
            </button>
          ) : (
            <button key="check" type="submit" className={primaryButton}>
              Check answers
            </button>
          )}
          <p role="alert" className="text-wrong">
            {warning}
          </p>
        </div>
      </form>
    </Section>
  );
}

function Option({
  name,
  option,
  picked,
  right,
  graded,
  onPick,
}: {
  name: string;
  option: Question["options"][number];
  picked: boolean;
  right: boolean;
  graded: boolean;
  onPick: () => void;
}) {
  const border = graded
    ? right
      ? "border-right-answer"
      : picked
        ? "border-wrong"
        : "border-line"
    : picked
      ? "border-accent"
      : "border-line hover:border-control";

  return (
    <label className={`flex gap-3 rounded-md border bg-surface px-4 py-3 ${graded ? "" : "cursor-pointer"} ${border}`}>
      <input
        type="radio"
        name={name}
        value={option.id}
        checked={picked}
        onChange={onPick}
        className="mt-1 size-4 shrink-0 accent-accent"
      />
      <span className="min-w-0 wrap-anywhere">
        <InlineCode text={option.text} />
        {graded && (
          <span className="mt-1.5 block text-muted">
            {(right || picked) && (
              <strong className={right ? "text-right-answer" : "text-wrong"}>
                {right ? (picked ? "Correct. " : "Correct answer. ") : "Your answer. "}
              </strong>
            )}
            <InlineCode text={option.explanation} />
          </span>
        )}
      </span>
    </label>
  );
}
