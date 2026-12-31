import type { ExamQuestion } from "./content/schema";
import { fieldsAnswer, fieldsOf, matchAnswer } from "./exam";
import type { Attempt, Progress } from "./progress/progress";
import type { Answers } from "./quiz";

/** What the browser needs to check saved answers from one quiz or exam, without its full questions. */
export type AnswerKey = {
  /** The id its attempts are saved under, such as "a-plus-core-1/displays". */
  id: string;
  title: string;
  questions: { id: string; domain: number; answer: string }[];
};

/** A question from any quiz or exam, ready to practice. */
export type PracticeQuestion = {
  question: ExamQuestion;
  /** Why each option is right or wrong. Mock exams don't have these. */
  notes?: Record<string, string>;
  /** Where to report a mistake in it. */
  page: string;
  /** The lessons that teach it. */
  lessons: { title: string; href: string }[];
};

/** The right answer, written the way answers are saved. */
export function rightAnswer(question: ExamQuestion): string {
  if (question.type === "choice") return [...question.answers].sort().join(",");
  if (question.type === "match") return matchAnswer(question, Object.fromEntries(question.pairs.map((pair) => [pair.id, pair.right])));
  if (question.type === "simulation") {
    return fieldsAnswer(question, Object.fromEntries(fieldsOf(question).map((field) => [field.id, field.answer])));
  }
  return question.steps.map((step) => step.id).join(",");
}

/**
 * Practice answers are saved as attempts of their own, one per question, so they
 * sync and erase like the rest. The prefix keeps them out of quiz and exam results.
 */
const PRACTICE = "practice:";

export function practiceAttempt(quizId: string, questionId: string, answer: string, right: boolean, id: string, at: string): Attempt {
  return { id, lessonId: PRACTICE + quizId, at, score: right ? 1 : 0, total: 1, answers: { [questionId]: answer } };
}

export type Missed = { quizId: string; questionId: string };

/**
 * Questions that were wrong the last time they were answered, in practice or in
 * a quiz. The one answered longest ago comes first, so a wrong answer in
 * practice sends a question to the back of the line. Blank exam answers don't
 * count, because an exam that ended early would add dozens of unseen questions.
 */
export function missedQuestions(progress: Progress, keys: AnswerKey[]): Missed[] {
  const latest = new Map<string, Record<string, { answer: string; turn: number }>>();
  progress.attempts.forEach((attempt, turn) => {
    const quizId = attempt.lessonId.startsWith(PRACTICE) ? attempt.lessonId.slice(PRACTICE.length) : attempt.lessonId;
    const answers = latest.get(quizId) ?? {};
    for (const [questionId, answer] of Object.entries(attempt.answers)) if (answer) answers[questionId] = { answer, turn };
    latest.set(quizId, answers);
  });
  return keys
    .flatMap((key) =>
      key.questions.flatMap(({ id, answer }) => {
        const last = latest.get(key.id)?.[id];
        return last && last.answer !== answer ? [{ quizId: key.id, questionId: id, turn: last.turn }] : [];
      }),
    )
    .sort((a, b) => a.turn - b.turn)
    .map(({ quizId, questionId }) => ({ quizId, questionId }));
}

export type DomainScore = { right: number; answered: number };

/**
 * How many questions were right in each domain, using the latest answer to each
 * one. Practice is left out: it repeats a question until it's right, so every
 * domain would end up at 100% and hide the weak spots.
 */
export function domainScores(progress: Progress, keys: AnswerKey[]): Map<number, DomainScore> {
  const latest = new Map<string, Answers>();
  for (const { lessonId, answers } of progress.attempts) latest.set(lessonId, { ...latest.get(lessonId), ...answers });
  const scores = new Map<number, DomainScore>();
  for (const key of keys) {
    for (const { id, domain, answer } of key.questions) {
      const picked = latest.get(key.id)?.[id];
      if (!picked) continue;
      const score = scores.get(domain) ?? { right: 0, answered: 0 };
      scores.set(domain, { right: score.right + (picked === answer ? 1 : 0), answered: score.answered + 1 });
    }
  }
  return scores;
}

/** Fewer answers than this say too little to call a domain weak. */
const ENOUGH = 5;

/** The domain with the lowest score, or null if none is under the 80% that passes a quiz. */
export function weakestDomain(scores: Map<number, DomainScore>): number | null {
  const share = ({ right, answered }: DomainScore) => right / answered;
  const weak = [...scores].filter(([, score]) => score.answered >= ENOUGH && score.right * 5 < score.answered * 4);
  weak.sort(([, a], [, b]) => share(a) - share(b));
  return weak[0]?.[0] ?? null;
}
