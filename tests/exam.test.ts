import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ExamQuestion, ExamQuestionOf } from "@/lib/content/schema";
import { clock, isAnswered, isRight, matchAnswer, pickedMatches, pickOption, questionOrder, scaledScore, scoreExam, shuffle } from "@/lib/exam";
import { parseDraft, readDraftText, subscribeToDrafts, writeDraft, type Draft } from "@/lib/exam-draft";
import { addExamAttempt, changesSince, emptyProgress, mergeProgress, missedQuestions } from "@/lib/progress/progress";
import { fakeStorage } from "./fake-storage";

const base = { objective: "1.1", prompt: "p", explanation: "e" };
const options = ["a", "b", "c", "d"].map((id) => ({ id, text: id }));
const one: ExamQuestionOf<"choice"> = { ...base, id: "one", type: "choice", options, answers: ["b"] };
const two: ExamQuestionOf<"choice"> = { ...base, id: "two", type: "choice", options, answers: ["c", "a"] };
const match: ExamQuestionOf<"match"> = {
  ...base,
  id: "match",
  objective: "2.1",
  type: "match",
  pairs: [
    { id: "a", left: "SSH", right: "secure" },
    { id: "b", left: "Telnet", right: "not secure" },
    { id: "c", left: "HTTPS", right: "secure" },
  ],
};
const order: ExamQuestionOf<"order"> = { ...base, id: "order", objective: "2.2", type: "order", steps: options.slice(0, 3) };

describe("answers", () => {
  it("replaces a single pick, and adds or drops picks when there are several answers", () => {
    expect(pickOption(one, "a", "b")).toBe("b");
    expect(pickOption(two, "c", "a")).toBe("a,c");
    expect(pickOption(two, "a,c", "c")).toBe("a");
  });

  it("needs exactly the right set, in any order", () => {
    expect(isRight(one, "b")).toBe(true);
    expect(isRight(one, undefined)).toBe(false);
    expect(isRight(two, "a,c")).toBe(true);
    expect(isRight(two, "a")).toBe(false);
    expect(isRight(two, "a,b,c")).toBe(false);
  });

  it("only counts a question as answered when nothing is missing", () => {
    expect([undefined, "", "a", "a,c", "a,b,c"].map((answer) => isAnswered(two, answer))).toEqual([false, false, false, true, false]);
    expect(isAnswered(match, matchAnswer(match, { a: "secure" }))).toBe(false);
    expect(isAnswered(order, undefined)).toBe(false);
  });

  it("grades matching when two items share an answer", () => {
    const picks = { a: "secure", b: "not secure", c: "secure" };
    expect(pickedMatches(match, matchAnswer(match, picks))).toEqual(picks);
    expect(isRight(match, matchAnswer(match, picks))).toBe(true);
    expect(isRight(match, matchAnswer(match, { ...picks, b: "secure" }))).toBe(false);
  });

  it("grades ordering", () => {
    expect(isRight(order, "a,b,c")).toBe(true);
    expect(isRight(order, "b,a,c")).toBe(false);
  });
});

describe("scoring", () => {
  it("counts right answers in total and per domain, with blanks as wrong", () => {
    const result = scoreExam([one, two, match, order], { one: "b", two: "a", order: "a,b,c" });
    expect(result).toMatchObject({ score: 2, total: 4 });
    expect(Object.fromEntries(result.byDomain)).toEqual({ 1: { score: 1, total: 2 }, 2: { score: 1, total: 2 } });
  });

  it.each([
    [0, 100],
    [90, 900],
    [64, 668],
    [65, 677],
    [67, 695],
    [68, 704],
  ])("%i of 90 is about %i out of 900", (score, scaled) => {
    expect(scaledScore(score, 90)).toBe(scaled);
  });
});

describe("shuffling", () => {
  const items = Array.from({ length: 90 }, (_, i) => i);

  it("keeps every item, and gives the same order for the same exam", () => {
    expect(shuffle(items, "x")).toEqual(shuffle(items, "x"));
    expect(shuffle(items, "x")).not.toEqual(shuffle(items, "y"));
    expect(shuffle(items, "x").sort((a, b) => a - b)).toEqual(items);
  });

  it("puts matching and ordering questions first", () => {
    const questions: ExamQuestion[] = [one, two, match, order];
    expect(questionOrder(questions, "x").slice(0, 2).every((q) => q.type !== "choice")).toBe(true);
  });
});

it("shows the time left", () => {
  expect([5_400_000, 3_599_001, 270_000, 900, -5].map(clock)).toEqual(["1:30:00", "1:00:00", "4:30", "0:01", "0:00"]);
});

describe("results in progress", () => {
  const attempt = { id: "x", lessonId: "c/mock-exam-1", at: "2026-01-01T00:00:00.000Z", score: 1, total: 4, answers: { one: "b" } };

  it("saves a result once, without touching any lesson", () => {
    const once = addExamAttempt(emptyProgress, attempt);
    expect(once).toEqual({ ...emptyProgress, attempts: [attempt] });
    expect(addExamAttempt(once, { ...attempt, score: 4 })).toBe(once);
    expect(missedQuestions(once, "c/lesson", [{ id: "one", answer: "a" }])).toEqual([]);
  });

  it("syncs and merges like a quiz attempt", () => {
    const guest = addExamAttempt(emptyProgress, attempt);
    expect(changesSince(emptyProgress, guest)?.attempts).toEqual([attempt]);
    expect(mergeProgress(emptyProgress, guest).attempts).toEqual([attempt]);
  });
});

describe("an exam in progress", () => {
  const draft: Draft = { id: "x", endsAt: 5, answers: { one: "b" }, flagged: ["two"], position: 3 };
  beforeEach(() => vi.stubGlobal("localStorage", fakeStorage()));

  it("is saved, read back and removed", () => {
    const listener = vi.fn();
    const stop = subscribeToDrafts(listener);
    writeDraft("c/exam", draft);
    expect(parseDraft(readDraftText("c/exam"))).toEqual(draft);
    expect(localStorage.getItem("mock-exam:c/exam")).toBeTruthy();
    writeDraft("c/exam", null);
    stop();
    expect(readDraftText("c/exam")).toBeNull();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it.each([null, "not json", "{}"])("ignores broken data: %s", (text) => {
    expect(parseDraft(text)).toBeNull();
  });

  it("still works in the open tab when storage is blocked", () => {
    const blocked = () => {
      throw new Error("blocked");
    };
    vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked, removeItem: blocked });
    writeDraft("c/exam", draft);
    expect(parseDraft(readDraftText("c/exam"))).toEqual(draft);
    writeDraft("c/exam", null);
    expect(readDraftText("c/exam")).toBeNull();
  });
});
