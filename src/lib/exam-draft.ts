import * as z from "zod/mini";

/**
 * Holds an exam that is still running, in this browser only. The finished
 * result goes into progress, like a quiz attempt.
 */
const PREFIX = "mock-exam:";

const draftSchema = z.object({
  /** Becomes the attempt id. It also decides how the questions are shuffled. */
  id: z.string(),
  /** Milliseconds since 1970. The clock keeps running while the page is closed. */
  endsAt: z.number(),
  answers: z.record(z.string(), z.string()),
  flagged: z.array(z.string()),
  /** Which question is open. One past the last is the review page. */
  position: z.number(),
});

export type Draft = z.infer<typeof draftSchema>;

const listeners = new Set<() => void>();
/** Used when the browser blocks localStorage. Lasts until the tab closes. */
const fallback = new Map<string, string>();

/** The saved text, which stays the same value until something changes. */
export function readDraftText(examId: string): string | null {
  const key = PREFIX + examId;
  try {
    return fallback.get(key) ?? localStorage.getItem(key);
  } catch {
    return fallback.get(key) ?? null;
  }
}

export function parseDraft(text: string | null): Draft | null {
  try {
    const result = draftSchema.safeParse(JSON.parse(text ?? ""));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

/** Saves the draft, or removes it when given null. */
export function writeDraft(examId: string, draft: Draft | null) {
  const key = PREFIX + examId;
  fallback.delete(key);
  try {
    if (draft) localStorage.setItem(key, JSON.stringify(draft));
    else localStorage.removeItem(key);
  } catch {
    if (draft) fallback.set(key, JSON.stringify(draft));
  }
  listeners.forEach((listener) => listener());
}

function onStorage(event: StorageEvent) {
  if (event.key === null || event.key.startsWith(PREFIX)) listeners.forEach((listener) => listener());
}

export function subscribeToDrafts(listener: () => void) {
  if (listeners.size === 0 && typeof window !== "undefined") window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== "undefined") window.removeEventListener("storage", onStorage);
  };
}
