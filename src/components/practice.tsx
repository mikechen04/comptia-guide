"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { isAnswered, isRight } from "@/lib/exam";
import { loadQuestions } from "@/lib/load-questions";
import { newId } from "@/lib/new-id";
import { addExamAttempt } from "@/lib/progress/progress";
import { updateProgress } from "@/lib/progress/store";
import { useProgress } from "@/lib/progress/use-progress";
import { missedQuestions, practiceAttempt, type AnswerKey, type Missed, type PracticeQuestion } from "@/lib/review";
import { primaryButton, secondaryButton } from "./button";
import { AnswerInput } from "./exam/answer-input";
import { AnswerReview } from "./exam/result";
import { ReportMistake } from "./feedback";
import { InlineCode } from "./inline-code";

/** One question at a time. The line of questions comes from saved progress, so leaving and coming back is fine. */
export function Practice({ keys }: { keys: AnswerKey[] }) {
  const progress = useProgress();
  const missed = missedQuestions(progress, keys);
  // The question on screen stays put after it's checked, even though it has left its place in line.
  const [checked, setChecked] = useState<{ item: Missed; turn: number } | null>(null);
  const [cleared, setCleared] = useState(0);
  const item = checked?.item ?? missed[0];
  const turn = checked?.turn ?? progress.attempts.length;

  if (!item) {
    return (
      <div className="mt-8 rounded-lg border border-line bg-surface p-6">
        <p role="status" className="text-xl font-bold">
          {cleared > 0 ? "All done. You got every missed question right." : "Nothing to practice right now."}
        </p>
        <p className="mt-2 text-muted">Questions you get wrong in a quiz or mock exam show up here.</p>
        <Link href="/dashboard" className={`${primaryButton} mt-5`}>
          Back to the dashboard
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="mt-3 text-lg text-muted">Get a question right and it leaves the list. Get it wrong and it comes back later.</p>
      <p role="status" className="mt-8 text-muted tabular-nums">
        {missed.length} left{cleared > 0 && `, ${cleared} cleared`}
      </p>
      <PracticeCard
        key={`${item.quizId}/${item.questionId}/${turn}`}
        item={item}
        source={keys.find((key) => key.id === item.quizId)?.title ?? ""}
        seed={String(turn)}
        last={missed.length === 0}
        onCheck={(answer, right) => {
          setChecked({ item, turn });
          if (right) setCleared(cleared + 1);
          const attempt = practiceAttempt(item.quizId, item.questionId, answer, right, newId(), new Date().toISOString());
          updateProgress((saved) => addExamAttempt(saved, attempt));
        }}
        onNext={() => setChecked(null)}
      />
    </>
  );
}

type CardProps = {
  item: Missed;
  source: string;
  seed: string;
  last: boolean;
  onCheck: (answer: string, right: boolean) => void;
  onNext: () => void;
};

function PracticeCard({ item: { quizId, questionId }, source, seed, last, onCheck, onNext }: CardProps) {
  const [loaded, setLoaded] = useState<PracticeQuestion | "failed" | null>(null);
  const [tries, setTries] = useState(0);
  const [answer, setAnswer] = useState<string>();
  const [done, setDone] = useState(false);
  const [warning, setWarning] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const ready = loaded !== null;

  useEffect(() => {
    let current = true;
    loadQuestions(quizId).then(
      (all) => current && setLoaded(all.find(({ question }) => question.id === questionId) ?? "failed"),
      () => current && setLoaded("failed"),
    );
    return () => {
      current = false;
    };
  }, [quizId, questionId, tries]);

  // Start each question and each result at the top, and let screen readers know that it changed.
  useEffect(() => {
    if (ready) heading.current?.focus();
  }, [ready, done]);

  if (!loaded) return <p className="mt-6 text-muted">Loading question…</p>;
  if (loaded === "failed") {
    return (
      <div className="mt-6">
        <p role="alert">The question didn&apos;t load. Check your connection and try again.</p>
        <button
          type="button"
          onClick={() => {
            setLoaded(null);
            setTries(tries + 1);
          }}
          className={`${secondaryButton} mt-4`}
        >
          Try again
        </button>
      </div>
    );
  }

  const { question, notes, page, lessons } = loaded;
  const right = isRight(question, answer);

  function check() {
    if (!answer || !isAnswered(question, answer)) {
      setWarning(question.type === "order" ? "Move the steps into order first." : "Finish your answer first.");
      return;
    }
    setWarning("");
    setDone(true);
    onCheck(answer, right);
  }

  return (
    <div className="mt-2 max-w-3xl">
      <h2 ref={heading} tabIndex={-1} className="scroll-mt-8 text-xl font-semibold outline-none wrap-anywhere">
        {done && <span className={`block ${right ? "text-right-answer" : "text-wrong"}`}>{right ? "Correct." : "Not quite. This one will come back."}</span>}
        <span id="prompt">
          <InlineCode text={question.prompt} />
        </span>
      </h2>
      <p className="mt-2 text-sm text-muted">From {source}</p>

      {done ? (
        <>
          <AnswerReview question={question} answer={answer} />
          {!right && answer && notes?.[answer] && (
            <p className="mt-3 text-muted">
              <strong className="text-ink">Why not yours: </strong>
              <InlineCode text={notes[answer]} />
            </p>
          )}
          <p className="mt-3 text-muted">
            <InlineCode text={question.explanation} />
          </p>
          {lessons.length > 0 && (
            <p className="mt-3 text-sm text-muted">
              Read more:{" "}
              {lessons.map((lesson, index) => (
                <span key={lesson.href}>
                  {index > 0 && ", "}
                  <Link href={lesson.href} className="text-accent underline underline-offset-4">
                    {lesson.title}
                  </Link>
                </span>
              ))}
            </p>
          )}
          <ReportMistake questionId={question.id} page={page} />
        </>
      ) : (
        <div className="mt-6">
          <AnswerInput question={question} seed={seed} answer={answer} onAnswer={setAnswer} />
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-4">
        {done ? (
          <button key="next" type="button" onClick={onNext} className={primaryButton}>
            {last ? "Finish" : "Next question"}
          </button>
        ) : (
          <button key="check" type="button" onClick={check} className={primaryButton}>
            Check answer
          </button>
        )}
        <p role="alert" className="text-wrong">
          {warning}
        </p>
      </div>
    </div>
  );
}
