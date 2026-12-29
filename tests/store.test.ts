import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyProgress, finishTask } from "@/lib/progress/progress";
import { eraseGuestProgress, getProgress, GUEST_KEY, readProgress, setActiveKey, subscribe, updateProgress } from "@/lib/progress/store";
import { fakeStorage } from "./fake-storage";

const finish = (lessonId: string) => updateProgress((p) => finishTask(p, lessonId, "2026-01-01T00:00:00.000Z"));

beforeEach(() => {
  vi.stubGlobal("localStorage", fakeStorage());
  setActiveKey(GUEST_KEY);
});

describe("saving progress", () => {
  it("writes to localStorage and tells the page", () => {
    const listener = vi.fn();
    const stop = subscribe(listener);
    finish("c/one");
    stop();
    expect(listener).toHaveBeenCalledOnce();
    expect(Object.keys(readProgress(GUEST_KEY).lessons)).toEqual(["c/one"]);
    expect(getProgress()).toBe(getProgress()); // React needs a stable value between changes.
  });

  it("keeps changes that another tab saved", () => {
    getProgress();
    const otherTab = finishTask(emptyProgress, "c/two", "2026-01-01T00:00:00.000Z");
    localStorage.setItem(GUEST_KEY, JSON.stringify(otherTab));
    finish("c/one");
    expect(Object.keys(getProgress().lessons).sort()).toEqual(["c/one", "c/two"]);
  });

  it.each(["not json", "{}", '{"lessons":5}'])("starts fresh when the saved data is broken: %s", (text) => {
    localStorage.setItem(GUEST_KEY, text);
    setActiveKey(GUEST_KEY);
    expect(getProgress()).toEqual(emptyProgress);
  });

  it("still works in the open tab when storage is blocked", () => {
    const blocked = () => {
      throw new Error("blocked");
    };
    vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked, removeItem: blocked });
    finish("c/one");
    expect(getProgress().lessons["c/one"]?.taskDoneAt).toBeTruthy();
  });
});

describe("erasing as a guest", () => {
  it("removes progress and running exams, and nothing else", () => {
    finish("c/one");
    for (const key of ["mock-exam:one", "mock-exam:two", "theme"]) localStorage.setItem(key, "x");
    eraseGuestProgress();
    expect([localStorage.getItem("mock-exam:one"), localStorage.getItem("mock-exam:two"), localStorage.getItem("theme")]).toEqual([null, null, "x"]);
    expect(getProgress()).toEqual(emptyProgress);
  });
});
