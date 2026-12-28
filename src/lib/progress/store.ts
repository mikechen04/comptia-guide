import { emptyProgress, progressSchema, type Progress } from "./progress";

/**
 * Holds progress in the browser. localStorage is the source of truth, so the
 * site works without an account and keeps working offline.
 */
export const GUEST_KEY = "progress:guest";
export const userKey = (userId: string) => `progress:user:${userId}`;

let activeKey = GUEST_KEY;
let current: Progress | null = null;
const listeners = new Set<() => void>();
/** Used when the browser blocks localStorage. Lasts until the tab closes. */
const fallback = new Map<string, string>();

function getItem(key: string): string | null {
  try {
    return fallback.get(key) ?? localStorage.getItem(key);
  } catch {
    return fallback.get(key) ?? null;
  }
}

export function readProgress(key: string): Progress {
  try {
    const result = progressSchema.safeParse(JSON.parse(getItem(key) ?? ""));
    return result.success ? result.data : emptyProgress;
  } catch {
    return emptyProgress; // Nothing saved yet, or it can't be read.
  }
}

/** Returns false if the browser refused to store it, in which case it only lasts until the tab closes. */
export function writeProgress(key: string, progress: Progress): boolean {
  const text = JSON.stringify(progress);
  let stored = true;
  try {
    localStorage.setItem(key, text);
    fallback.delete(key);
  } catch {
    fallback.set(key, text);
    stored = false;
  }
  if (key === activeKey) refresh();
  return stored;
}

export function removeProgress(key: string) {
  fallback.delete(key);
  try {
    localStorage.removeItem(key);
  } catch {
    // Storage is blocked, so there is nothing to remove.
  }
  if (key === activeKey) refresh();
}

function refresh() {
  current = null;
  listeners.forEach((listener) => listener());
}

/** Switches between guest progress and an account's progress. */
export function setActiveKey(key: string) {
  activeKey = key;
  refresh();
}

export const getActiveKey = () => activeKey;

export function getProgress(): Progress {
  return (current ??= readProgress(activeKey));
}

/** Reads the saved copy again before changing it, so two open tabs don't undo each other. */
export function updateProgress(change: (progress: Progress) => Progress) {
  writeProgress(activeKey, change(readProgress(activeKey)));
}

function onStorage(event: StorageEvent) {
  if (event.key === null || event.key === activeKey) refresh();
}

export function subscribe(listener: () => void) {
  if (listeners.size === 0 && typeof window !== "undefined") window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== "undefined") window.removeEventListener("storage", onStorage);
  };
}
