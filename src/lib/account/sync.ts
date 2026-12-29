import { changesSince, emptyProgress, eraseBefore, mergeProgress, type Progress } from "../progress/progress";
import { GUEST_KEY, readProgress, removeProgress, setActiveKey, subscribe, userKey, writeProgress } from "../progress/store";

/** Where an account's progress is stored. Supabase in the app, a fake in tests. */
export type Remote = {
  load(): Promise<Progress>;
  /** Gets only what changed, plus the current last lesson and Watch/Read choice. */
  /**
   * Returns when the account was last erased, or null. If that is later than
   * changes.erasedAt, another device erased it and nothing was saved.
   */
  save(changes: Progress): Promise<string | null>;
  /** Erases all progress in the account and returns the time to record for it. */
  erase(at: string): Promise<string>;
};

export type SyncStatus = "saving" | "saved" | "error";
export type Sync = {
  /** Saves anything outstanding now. Returns true if the account is up to date. */
  flush(): Promise<boolean>;
  /** Erases progress in the account, then in this browser. If it throws, nothing was removed here. */
  erase(): Promise<void>;
  /** Stops syncing and goes back to guest progress. */
  stop(): void;
};

type Options = { onStatus?: (status: SyncStatus) => void; saveDelay?: number; retryDelay?: number };

/**
 * Connects this browser to an account:
 * 1. Moves guest progress into the account's copy in this browser.
 * 2. Loads the account from the server and merges the two.
 * 3. Sends what's missing, then keeps sending changes as they happen.
 *
 * The browser copy is written first every time, so nothing is lost offline.
 */
export function startSync(userId: string, remote: Remote, options: Options = {}): Sync {
  const { onStatus = () => {}, saveDelay = 400, retryDelay = 15_000 } = options;
  const key = userKey(userId);
  /** What the server is known to have. Null until the first load. */
  let saved: Progress | null = null;
  let running: Promise<boolean> | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;

  const guest = readProgress(GUEST_KEY);
  if (changesSince(emptyProgress, guest)) {
    const stored = writeProgress(key, mergeProgress(readProgress(key), guest));
    // Clear the guest copy so the next person on this computer doesn't get it.
    if (stored) removeProgress(GUEST_KEY);
  }
  setActiveKey(key);

  async function run(): Promise<boolean> {
    try {
      if (!saved) {
        onStatus("saving");
        const loaded = await remote.load();
        if (stopped) return false;
        saved = loaded;
        // Read again here, since the user may have done more while this was loading.
        writeProgress(key, mergeProgress(loaded, readProgress(key)));
      }
      for (;;) {
        const now = readProgress(key);
        const changes = changesSince(saved, now);
        if (!changes) break;
        onStatus("saving");
        const erasedAt = await remote.save(changes);
        if (stopped) return false;
        if ((erasedAt ?? "") > (now.erasedAt ?? "")) {
          // Erased on another device since we loaded. Load again, which drops the old work here too.
          const loaded = await remote.load();
          if (stopped) return false;
          saved = loaded;
          writeProgress(key, mergeProgress(loaded, readProgress(key)));
        } else {
          saved = now;
        }
      }
      onStatus("saved");
      return true;
    } catch {
      if (!stopped) {
        onStatus("error");
        schedule(retryDelay);
      }
      return false;
    }
  }

  function flush(): Promise<boolean> {
    clearTimeout(timer);
    // One run at a time, so saves can't arrive out of order.
    return (running ??= run().finally(() => (running = null)));
  }

  async function erase() {
    // Wait for a save that's under way, so it can't put old work back afterwards.
    while (running) await running;
    clearTimeout(timer);
    if (stopped) throw new Error("Signed out");
    const erasing = (async () => {
      const erasedAt = await remote.erase(new Date().toISOString());
      saved = { ...emptyProgress, erasedAt };
      // Anything done while this was running is newer than the erase, so it stays.
      writeProgress(key, eraseBefore(readProgress(key), erasedAt));
    })();
    // Holds back other saves until the erase ends, whichever way it ends.
    running = erasing.then(
      () => true,
      () => false,
    );
    try {
      await erasing;
    } catch (error) {
      saved = null; // The erase may have worked even if the answer got lost, so load again to find out.
      throw error;
    } finally {
      running = null;
      schedule(0);
    }
  }

  function schedule(delay: number) {
    clearTimeout(timer);
    if (!stopped) timer = setTimeout(flush, delay);
  }

  const unsubscribe = subscribe(() => {
    if (saved && changesSince(saved, readProgress(key))) schedule(saveDelay);
  });
  void flush();

  return {
    flush,
    erase,
    stop() {
      stopped = true;
      clearTimeout(timer);
      unsubscribe();
      const upToDate = saved !== null && !changesSince(saved, readProgress(key));
      setActiveKey(GUEST_KEY);
      // Keep unsaved work in this browser. It is sent the next time this account signs in.
      if (upToDate) removeProgress(key);
    },
  };
}
