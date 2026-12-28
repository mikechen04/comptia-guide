import { describe, expect, it } from "vitest";
import type { Question } from "@/lib/content/schema";
import { isPass, scoreQuiz } from "@/lib/quiz";

const questions: Question[] = ["q1", "q2", "q3", "q4", "q5"].map((id) => ({
  id,
  prompt: id,
  options: ["a", "b", "c"].map((option) => ({ id: option, text: option, explanation: option })),
  answer: "b",
}));

describe("isPass", () => {
  it.each([
    [4, 5, true], // exactly 80%
    [3, 5, false],
    [5, 6, true],
    [4, 6, false],
    [6, 7, true],
    [5, 7, false],
    [7, 8, true],
    [6, 8, false],
    [0, 0, false],
  ])("%i of %i passes: %s", (score, total, expected) => expect(isPass(score, total)).toBe(expected));
});

describe("scoreQuiz", () => {
  it("counts right answers", () => {
    expect(scoreQuiz(questions, { q1: "b", q2: "b", q3: "b", q4: "b", q5: "a" })).toEqual({ score: 4, total: 5, passed: true });
  });

  it("counts unanswered and unknown questions as wrong", () => {
    expect(scoreQuiz(questions, { q1: "b", other: "b" })).toEqual({ score: 1, total: 5, passed: false });
  });
});
