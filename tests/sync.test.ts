import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startSync } from "@/lib/account/sync";
import { addAttempt, emptyProgress, finishTask, isComplete, mergeProgress, type Progress } from "@/lib/progress/progress";
import { getProgress, GUEST_KEY, readProgress, setActiveKey, updateProgress, userKey, writeProgress } from "@/lib/progress/store";
import { fakeStorage } from "./fake-storage";

const at = (day: number) => `2026-01-0${day}T00:00:00.000Z`;

/** A lesson finished on the given day. */
function finished(lessonId: string, day: number): Progress {
  const attempt = { id: `${lessonId}-${day}`, lessonId, at: at(day), score: 5, total: 5, answers: {} };
  return finishTask(addAttempt(emptyProgress, attempt, true), lessonId, at(day));
}

function fakeRemote(start: Progress = emptyProgress) {
  const remote = {
    data: start,
    online: true,
    load: vi.fn(async (): Promise<Progress> => {
      if (!remote.online) throw new Error("offline");
      return remote.data;
    }),
    save: vi.fn(async (changes: Progress): Promise<void> => {
      if (!remote.online) throw new Error("offline");
      remote.data = mergeProgress(remote.data, changes);
    }),
  };
  return remote;
}

const completed = (progress: Progress) => Object.keys(progress.lessons).filter((id) => isComplete(progress, id)).sort();

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("localStorage", fakeStorage());
  setActiveKey(GUEST_KEY);
});
afterEach(() => vi.useRealTimers());

describe("signing in", () => {
  it("adds guest progress to the account and keeps the account's own", async () => {
    writeProgress(GUEST_KEY, finished("c/guest", 2));
    const remote = fakeRemote(finished("c/account", 1));
    const sync = startSync("ann", remote);
    expect(await sync.flush()).toBe(true);

    expect(completed(remote.data)).toEqual(["c/account", "c/guest"]);
    expect(completed(getProgress())).toEqual(["c/account", "c/guest"]);
    expect(remote.data.attempts).toHaveLength(2);
    sync.stop();
  });

  it("never overwrites a lesson the account already completed", async () => {
    writeProgress(GUEST_KEY, finished("c/one", 5));
    const remote = fakeRemote(finished("c/one", 1));
    const sync = startSync("ann", remote);
    await sync.flush();
    expect(remote.data.lessons["c/one"]?.completedAt).toBe(at(1));
    sync.stop();
  });

  it("doesn't give one person's progress to the next person on the same computer", async () => {
    writeProgress(GUEST_KEY, finished("c/one", 1));
    const ann = startSync("ann", fakeRemote());
    await ann.flush();
    ann.stop();
    expect(getProgress()).toEqual(emptyProgress);
    expect(readProgress(userKey("ann"))).toEqual(emptyProgress);

    const bobRemote = fakeRemote();
    const bob = startSync("bob", bobRemote);
    await bob.flush();
    expect(completed(bobRemote.data)).toEqual([]);
    bob.stop();
  });

  it("keeps work done while the account is still loading", async () => {
    const remote = fakeRemote(finished("c/account", 1));
    const sync = startSync("ann", remote);
    updateProgress((progress) => mergeProgress(progress, finished("c/new", 2)));
    await sync.flush();
    expect(completed(remote.data)).toEqual(["c/account", "c/new"]);
    sync.stop();
  });
});

describe("staying in sync", () => {
  it("sends later changes, and only what changed", async () => {
    const remote = fakeRemote(finished("c/one", 1));
    const sync = startSync("ann", remote);
    await sync.flush();
    remote.save.mockClear();
    updateProgress((progress) => mergeProgress(progress, finished("c/two", 2)));
    await vi.advanceTimersByTimeAsync(1000);
    expect(remote.save).toHaveBeenCalledOnce();
    expect(Object.keys(remote.save.mock.calls[0]![0].lessons)).toEqual(["c/two"]);
    sync.stop();
  });

  it("retries after going offline", async () => {
    writeProgress(GUEST_KEY, finished("c/one", 1));
    const remote = fakeRemote();
    remote.online = false;
    const statuses: string[] = [];
    const sync = startSync("ann", remote, { onStatus: (status) => statuses.push(status) });
    expect(await sync.flush()).toBe(false);
    expect(completed(getProgress())).toEqual(["c/one"]);

    remote.online = true;
    await vi.advanceTimersByTimeAsync(20_000);
    expect(completed(remote.data)).toEqual(["c/one"]);
    const steps = statuses.filter((status, index) => status !== statuses[index - 1]);
    expect(steps).toEqual(["saving", "error", "saving", "saved"]);
    sync.stop();
  });

  it("keeps unsaved work for the next sign-in if you sign out offline", async () => {
    const remote = fakeRemote();
    const first = startSync("ann", remote);
    await first.flush();
    remote.online = false;
    updateProgress((progress) => mergeProgress(progress, finished("c/one", 1)));
    await first.flush();
    first.stop();
    expect(getProgress()).toEqual(emptyProgress);

    remote.online = true;
    const second = startSync("ann", remote);
    await second.flush();
    expect(completed(remote.data)).toEqual(["c/one"]);
    second.stop();
  });
});
