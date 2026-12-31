import { describe, expect, it } from "vitest";
import {
  addAttempt,
  emptyLesson,
  emptyProgress,
  finishTask,
  isComplete,
  isLabComplete,
  labIdOf,
  mergeProgress,
  nextUp,
  setChecked,
  toggleStep,
  type Progress,
} from "@/lib/progress/progress";

const day = (n: number) => `2026-01-0${n}T00:00:00.000Z`;
const attempt = (id: string, n: number, answers = {}) => ({ id, lessonId: "c/one", at: day(n), score: 0, total: 5, answers });

describe("labs", () => {
  const lab = labIdOf("one");
  const ticked = (...steps: string[]) => steps.reduce((progress, step) => toggleStep(progress, lab, step), emptyProgress);

  it("are complete only while every step is ticked", () => {
    expect(isLabComplete(emptyProgress, lab, ["a", "b"])).toBe(false);
    expect(isLabComplete(ticked("a"), lab, ["a", "b"])).toBe(false);
    expect(isLabComplete(ticked("a", "b"), lab, ["a", "b"])).toBe(true);
    expect(isLabComplete(ticked("a", "b", "a"), lab, ["a", "b"])).toBe(false);
  });

  it("join the steps ticked on two devices", () => {
    expect(isLabComplete(mergeProgress(ticked("a"), ticked("b")), lab, ["a", "b"])).toBe(true);
  });

  it("are erased with everything else", () => {
    expect(mergeProgress(ticked("a"), { ...emptyProgress, erasedAt: day(1) }).lessons).toEqual({});
  });
});

describe("completing a lesson", () => {
  it("needs both the quiz and the task, in either order", () => {
    const quizOnly = addAttempt(emptyProgress, attempt("a", 1), true);
    expect(isComplete(quizOnly, "c/one")).toBe(false);
    expect(finishTask(quizOnly, "c/one", day(2)).lessons["c/one"]?.completedAt).toBe(day(2));

    const taskOnly = finishTask(emptyProgress, "c/one", day(1));
    expect(isComplete(taskOnly, "c/one")).toBe(false);
    expect(isComplete(addAttempt(taskOnly, attempt("a", 2), true), "c/one")).toBe(true);
  });

  it("stays complete after a failed retry or an unticked box", () => {
    let progress = finishTask(addAttempt(emptyProgress, attempt("a", 1), true), "c/one", day(2));
    progress = addAttempt(progress, attempt("b", 3), false);
    progress = setChecked(progress, "c/one", []);
    expect(progress.lessons["c/one"]?.completedAt).toBe(day(2));
    expect(progress.attempts).toHaveLength(2);
  });

  it("doesn't count a failed quiz", () => {
    expect(finishTask(addAttempt(emptyProgress, attempt("a", 1), false), "c/one", day(1)).lessons["c/one"]?.completedAt).toBeNull();
  });
});

describe("mergeProgress", () => {
  const done = { quizPassedAt: day(1), taskDoneAt: day(2), completedAt: day(2), checked: [] };
  const account: Progress = {
    lessons: { "c/one": done, "c/two": { ...emptyLesson, quizPassedAt: day(1) } },
    attempts: [attempt("a", 1), attempt("b", 3)],
    lastLesson: { lessonId: "c/two", at: day(3) },
    learnMode: { mode: "read", at: day(1) },
    erasedAt: null,
  };
  const guest: Progress = {
    lessons: {
      "c/one": { ...emptyLesson, checked: ["x"] },
      "c/two": { ...emptyLesson, taskDoneAt: day(4) },
      "c/three": { quizPassedAt: day(4), taskDoneAt: day(4), completedAt: day(4), checked: [] },
    },
    attempts: [attempt("b", 3), attempt("c", 2)],
    lastLesson: { lessonId: "c/three", at: day(4) },
    learnMode: { mode: "watch", at: day(4) },
    erasedAt: null,
  };

  it.each([
    ["guest into account", mergeProgress(account, guest)],
    ["account into guest", mergeProgress(guest, account)],
  ])("keeps everything finished on either side: %s", (_, merged) => {
    expect(merged.lessons["c/one"]).toEqual({ ...done, checked: ["x"] });
    expect(isComplete(merged, "c/three")).toBe(true);
    expect(merged.lastLesson?.lessonId).toBe("c/three");
    expect(merged.learnMode?.mode).toBe("watch");
  });

  it("completes a lesson when each side did one half", () => {
    expect(mergeProgress(account, guest).lessons["c/two"]?.completedAt).toBe(day(4));
  });

  it("keeps the first completion date when both sides finished", () => {
    const later = { lessons: { "c/one": { ...done, completedAt: day(5) } }, attempts: [], lastLesson: null, learnMode: null, erasedAt: null };
    expect(mergeProgress(account, later).lessons["c/one"]?.completedAt).toBe(day(2));
    expect(mergeProgress(later, account).lessons["c/one"]?.completedAt).toBe(day(2));
  });

  it("keeps each attempt once, oldest first", () => {
    expect(mergeProgress(account, guest).attempts.map((a) => a.id)).toEqual(["a", "c", "b"]);
  });

  it("changes nothing when run twice, or with empty progress", () => {
    const once = mergeProgress(account, guest);
    expect(mergeProgress(once, guest)).toEqual(once);
    expect(mergeProgress(account, emptyProgress)).toEqual(account);
    expect(mergeProgress(emptyProgress, account)).toEqual(account);
  });
});

describe("nextUp", () => {
  const ids = ["c/one", "c/two", "c/three"];
  const at = (last: string | null, ...finished: string[]): Progress => ({
    ...emptyProgress,
    lastLesson: last ? { lessonId: last, at: day(1) } : null,
    lessons: Object.fromEntries(finished.map((id) => [id, { ...emptyLesson, completedAt: day(1) }])),
  });

  it.each([
    ["a new visitor starts at the first lesson", at(null), "c/one"],
    ["an unfinished last lesson comes back", at("c/two"), "c/two"],
    ["a finished last lesson moves on", at("c/two", "c/two"), "c/three"],
    ["skipped lessons come back at the end", at("c/three", "c/three", "c/two"), "c/one"],
    ["nothing is left when all are done", at("c/one", ...ids), null],
  ])("%s", (_, progress, expected) => expect(nextUp(progress, ids)).toBe(expected));
});
