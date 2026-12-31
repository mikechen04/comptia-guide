"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { primaryButton } from "@/components/button";
import type { Exam } from "@/lib/content/schema";
import { isAnswered, isPbqExam, scoreExam } from "@/lib/exam";
import { parseDraft, readDraftText, subscribeToDrafts, writeDraft, type Draft } from "@/lib/exam-draft";
import { newId } from "@/lib/new-id";
import { addExamAttempt } from "@/lib/progress/progress";
import { updateProgress } from "@/lib/progress/store";
import { useProgress } from "@/lib/progress/use-progress";
import { PastAttempts } from "./past-attempts";
import { ExamResult, type LessonLinks } from "./result";
import { ExamRun } from "./run";

type Props = {
  examId: string;
  exam: Exam;
  domains: { number: number; title: string }[];
  /** The lessons that teach each objective. */
  lessons: LessonLinks;
};

/** Shows the start page, the running exam or a result. */
export function MockExam({ examId, exam, domains, lessons }: Props) {
  const draftText = useSyncExternalStore(subscribeToDrafts, () => readDraftText(examId), () => null);
  const draft = useMemo(() => parseDraft(draftText), [draftText]);
  const attempts = useProgress()
    .attempts.filter((attempt) => attempt.lessonId === examId)
    .reverse();
  const [shown, setShown] = useState<{ id: string; timeUp: boolean } | null>(null);
  const shownAttempt = attempts.find((attempt) => attempt.id === shown?.id);

  function start() {
    setShown(null);
    writeDraft(examId, { id: newId(), endsAt: Date.now() + exam.minutes * 60_000, answers: {}, flagged: [], position: 0 });
  }

  function finish(finished: Draft, timeUp: boolean) {
    // An exam that was opened and left blank isn't worth keeping.
    if (!timeUp || exam.questions.some((question) => isAnswered(question, finished.answers[question.id]))) {
      const { score, total } = scoreExam(exam.questions, finished.answers);
      const attempt = { id: finished.id, lessonId: examId, at: new Date().toISOString(), score, total, answers: finished.answers };
      updateProgress((progress) => addExamAttempt(progress, attempt));
      setShown({ id: finished.id, timeUp });
    }
    writeDraft(examId, null);
  }

  if (draft) {
    return (
      <ExamRun
        key={draft.id}
        questions={exam.questions}
        draft={draft}
        onChange={(change) => writeDraft(examId, { ...draft, ...change })}
        onFinish={(timeUp) => finish(draft, timeUp)}
      />
    );
  }

  if (shownAttempt) {
    return (
      <ExamResult
        key={shownAttempt.id}
        exam={exam}
        attempt={shownAttempt}
        timeUp={shown?.timeUp ?? false}
        domains={domains}
        lessons={lessons}
        onClose={() => setShown(null)}
      />
    );
  }

  const pbq = isPbqExam(exam.questions);
  return (
    <>
      <ul className="mt-8 max-w-2xl list-disc space-y-2 pl-5 text-muted">
        <li>The clock keeps running if you close the page. Your answers are kept in this browser.</li>
        <li>You can skip questions, flag them and come back. A blank answer counts as wrong.</li>
        <li>
          {pbq
            ? "You get a point for each right setting, even if the rest of the question is wrong."
            : "Questions with several parts need every part right."}
        </li>
        {pbq && <li>Some screens have a command line. Type help to see which commands work there.</li>}
        <li>You see the answers and explanations at the end.</li>
      </ul>
      <button type="button" onClick={start} className={`${primaryButton} mt-8`}>
        {attempts.length > 0 ? "Take it again" : "Start the exam"}
      </button>
      <PastAttempts attempts={attempts} passingScore={exam.passingScore} onShow={(id) => setShown({ id, timeUp: false })} />
    </>
  );
}
