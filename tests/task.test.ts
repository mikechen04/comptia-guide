import { describe, expect, it } from "vitest";
import type { TaskOf } from "@/lib/content/schema";
import { checkFillIn, checkMatch, checkOrder, mixUp } from "@/lib/task";

const base = { title: "t", instructions: "i" };

describe("task checks", () => {
  it("match: lists pairs that are wrong or empty", () => {
    const task: TaskOf<"match"> = {
      ...base,
      type: "match",
      pairs: [
        { id: "ssh", left: "SSH", right: "22" },
        { id: "dns", left: "DNS", right: "53" },
        { id: "rdp", left: "RDP", right: "3389" },
      ],
    };
    expect(checkMatch(task, { ssh: "22", dns: "3389" })).toEqual(["dns", "rdp"]);
    expect(checkMatch(task, { ssh: "22", dns: "53", rdp: "3389" })).toEqual([]);
  });

  it("order: lists steps in the wrong spot", () => {
    const task: TaskOf<"order"> = { ...base, type: "order", steps: ["a", "b", "c"].map((id) => ({ id, text: id })) };
    expect(checkOrder(task, ["a", "c", "b"])).toEqual(["b", "c"]);
    expect(checkOrder(task, ["a", "b", "c"])).toEqual([]);
  });

  it("fill-in: ignores capitals and outer spaces", () => {
    const task: TaskOf<"fill-in"> = {
      ...base,
      type: "fill-in",
      questions: [{ id: "mask", prompt: "p", answers: ["/24", "Class C"], hint: "h" }],
    };
    expect(checkFillIn(task, { mask: " class c " })).toEqual([]);
    expect(checkFillIn(task, {})).toEqual(["mask"]);
  });
});

describe("mixUp", () => {
  it.each([3, 4, 5, 6, 7, 8])("keeps all %i items but never the original order", (length) => {
    const items = Array.from({ length }, (_, index) => index);
    const mixed = mixUp(items);
    expect(mixed).not.toEqual(items);
    expect([...mixed].sort()).toEqual(items);
  });
});
