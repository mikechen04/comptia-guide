import { describe, expect, it } from "vitest";
import { nameProblem } from "@/lib/account/profile";
import { levelOf, xpOf } from "@/lib/level";
import { emptyLesson, emptyProgress, finishTask, labIdOf, mergeProgress, toggleStep } from "@/lib/progress/progress";

const day = "2026-01-01T00:00:00.000Z";

describe("XP", () => {
  it("gives 50 for the quiz, 30 for the task and 20 for finishing", () => {
    const quizOnly = { ...emptyProgress, lessons: { "c/one": { ...emptyLesson, quizPassedAt: day } } };
    expect(xpOf(emptyProgress)).toBe(0);
    expect(xpOf(quizOnly)).toBe(50);
    expect(xpOf(finishTask(quizOnly, "c/one", day))).toBe(100);
  });

  it("doesn't count the same lesson twice when devices merge", () => {
    const done = finishTask(emptyProgress, "c/one", day);
    expect(xpOf(mergeProgress(done, done))).toBe(30);
  });
});

it("gives no XP for labs", () => {
  expect(xpOf(toggleStep(emptyProgress, labIdOf("one"), "step"))).toBe(0);
});

describe("levels", () => {
  it.each([
    [0, 1, 0, 100],
    [99, 1, 99, 100],
    [100, 2, 0, 200],
    [299, 2, 199, 200],
    [300, 3, 0, 300],
    [6600, 12, 0, 1200],
  ])("%i XP is level %i", (xp, level, earned, needed) => {
    expect(levelOf(xp)).toMatchObject({ level, earned, needed });
  });

  it("changes the title as levels go up", () => {
    expect(levelOf(0).title).toBe("New Hire");
    expect(levelOf(100).title).toBe("Cable Runner");
    expect(levelOf(6600).title).toBe("A+ Legend");
  });
});

describe("display names", () => {
  it.each(["Mike", "まさ", "a b"])("accepts %s", (name) => expect(nameProblem(name)).toBeNull());
  it.each(["", "x", "a".repeat(21), "Mi\u200Bke"])("refuses %j", (name) => expect(nameProblem(name)).toBeTruthy());
});
