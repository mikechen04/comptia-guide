import { describe, expect, it } from "vitest";
import { loadCerts } from "@/lib/content/load";
import { loadAnswerKeys, loadPracticeSets } from "@/lib/content/practice";
import { isRight } from "@/lib/exam";
import { xpOf } from "@/lib/level";
import { addExamAttempt, emptyProgress, eraseBefore, type Attempt, type Progress } from "@/lib/progress/progress";
import { domainScores, missedQuestions, practiceAttempt, rightAnswer, weakestDomain, type AnswerKey } from "@/lib/review";

const at = (n: number) => `2026-01-01T00:00:${String(n).padStart(2, "0")}.000Z`;
const keys: AnswerKey[] = [
  { id: "c/one", title: "One", questions: [{ id: "q1", domain: 1, answer: "a" }, { id: "q2", domain: 1, answer: "a" }] },
  { id: "c/mock-exam-1", title: "Mock exam 1", questions: [{ id: "q1", domain: 2, answer: "a,c" }] },
];
const save = (...attempts: Attempt[]) => attempts.reduce<Progress>(addExamAttempt, emptyProgress);
const quiz = (n: number, lessonId: string, answers: Attempt["answers"]): Attempt => ({ id: `quiz-${n}`, lessonId, at: at(n), score: 0, total: 5, answers });
const practice = (n: number, quizId: string, questionId: string, answer: string, right: boolean) =>
  practiceAttempt(quizId, questionId, answer, right, `practice-${n}`, at(n));
const missed = (progress: Progress) => missedQuestions(progress, keys).map(({ quizId, questionId }) => `${quizId} ${questionId}`);

describe("missed questions", () => {
  const start = [quiz(1, "c/one", { q1: "b", q2: "b" }), quiz(2, "c/mock-exam-1", { q1: "a" })];

  it("come from every quiz and exam, oldest first", () => {
    expect(missed(save(...start))).toEqual(["c/one q1", "c/one q2", "c/mock-exam-1 q1"]);
  });

  it("go to the back after a wrong practice answer, and leave after a right one", () => {
    const wrong = [...start, practice(3, "c/one", "q1", "c", false)];
    expect(missed(save(...wrong))).toEqual(["c/one q2", "c/mock-exam-1 q1", "c/one q1"]);
    expect(missed(save(...wrong, practice(4, "c/one", "q1", "a", true)))).toEqual(["c/one q2", "c/mock-exam-1 q1"]);
  });

  it("come back when a later quiz gets them wrong again", () => {
    const fixed = [...start, practice(3, "c/one", "q1", "a", true), quiz(4, "c/one", { q1: "b", q2: "a" })];
    expect(missed(save(...fixed))).toEqual(["c/mock-exam-1 q1", "c/one q1"]);
  });

  it("leave out blanks and questions that no longer exist", () => {
    expect(missed(save(quiz(1, "c/one", { q1: "", gone: "b" }), quiz(2, "c/gone", { q1: "b" })))).toEqual([]);
  });
});

describe("practice answers", () => {
  const progress = save(quiz(1, "c/one", { q1: "b" }), practice(2, "c/one", "q1", "a", true));

  it("give no XP, finish no lesson and don't show up as quiz or exam results", () => {
    expect([xpOf(progress), progress.lessons]).toEqual([0, {}]);
    expect(progress.attempts.filter(({ lessonId }) => lessonId === "c/one")).toHaveLength(1);
  });

  it("are erased with the rest", () => expect(eraseBefore(progress, at(3)).attempts).toEqual([]));
});

describe("domain scores", () => {
  it("use the latest quiz answer to each question, and ignore practice and blanks", () => {
    const progress = save(
      quiz(1, "c/one", { q1: "b", q2: "b" }),
      quiz(2, "c/one", { q1: "a" }),
      practice(3, "c/one", "q2", "a", true),
      quiz(4, "c/mock-exam-1", { q1: "" }),
    );
    expect(Object.fromEntries(domainScores(progress, keys))).toEqual({ 1: { right: 1, answered: 2 } });
  });

  it("point out the lowest domain under 80%, once it has 5 answers", () => {
    const weakest = (...scores: [number, number, number][]) =>
      weakestDomain(new Map(scores.map(([domain, right, answered]) => [domain, { right, answered }])));
    expect(weakest([1, 3, 5], [2, 10, 20], [3, 0, 4])).toBe(2);
    expect(weakest([1, 4, 5], [2, 20, 20])).toBeNull();
    expect(weakest()).toBeNull();
  });
});

describe("the real questions", () => {
  const sets = loadCerts().flatMap((cert) => loadPracticeSets(cert).map((set) => ({ cert, set })));

  it("all have a right answer that grades as right, and a lesson to read", () => {
    for (const { question, lessons } of sets.flatMap(({ set }) => set.questions)) {
      expect([question.id, isRight(question, rightAnswer(question)), lessons.length > 0]).toEqual([question.id, true, true]);
    }
  });

  it("include the section quizzes and mock exams", () => {
    const ids = loadCerts().flatMap(loadAnswerKeys).map((key) => key.id);
    expect(ids).toEqual(expect.arrayContaining(["a-plus-core-1/displays", "a-plus-core-1/section-quiz-1", "a-plus-core-2/mock-exam-1"]));
    expect(new Set(ids).size).toBe(ids.length);
  });
});
