import * as z from "zod/mini";
import type { Answers } from "../quiz";

/** Times are ISO strings in UTC, such as "2026-01-31T09:00:00.000Z", so they sort as text. */
const time = z.string();

const lessonProgressSchema = z.object({
  quizPassedAt: z.nullable(time),
  taskDoneAt: z.nullable(time),
  /** Set once both parts are done. Never cleared after that. */
  completedAt: z.nullable(time),
  /** Ticked items of a checklist task. */
  checked: z.array(z.string()),
});

const attemptSchema = z.object({
  id: z.string(),
  /** A lesson's quiz, or a mock exam such as "a-plus-core-1/mock-exam-1". */
  lessonId: z.string(),
  at: time,
  score: z.number(),
  total: z.number(),
  answers: z.record(z.string(), z.string()),
});

export const progressSchema = z.object({
  /** Keyed by lesson id, which is "cert/lesson". */
  lessons: z.record(z.string(), lessonProgressSchema),
  attempts: z.array(attemptSchema),
  lastLesson: z.nullable(z.object({ lessonId: z.string(), at: time })),
  learnMode: z.nullable(z.object({ mode: z.enum(["watch", "read"]), at: time })),
});

export type Progress = z.infer<typeof progressSchema>;
export type LessonProgress = z.infer<typeof lessonProgressSchema>;
export type Attempt = z.infer<typeof attemptSchema>;
export type LearnMode = "watch" | "read";

export const emptyProgress: Progress = { lessons: {}, attempts: [], lastLesson: null, learnMode: null };
export const emptyLesson: LessonProgress = { quizPassedAt: null, taskDoneAt: null, completedAt: null, checked: [] };

export const lessonIdOf = (certSlug: string, lessonSlug: string) => `${certSlug}/${lessonSlug}`;

const earliest = (a: string | null, b: string | null) => (a && b ? (a < b ? a : b) : (a ?? b));

/** Marks a lesson complete once the quiz is passed and the task is done. */
function settle(lesson: LessonProgress): LessonProgress {
  if (lesson.completedAt || !lesson.quizPassedAt || !lesson.taskDoneAt) return lesson;
  const later = lesson.quizPassedAt > lesson.taskDoneAt ? lesson.quizPassedAt : lesson.taskDoneAt;
  return { ...lesson, completedAt: later };
}

function changeLesson(progress: Progress, lessonId: string, change: Partial<LessonProgress>): Progress {
  const lesson = settle({ ...emptyLesson, ...progress.lessons[lessonId], ...change });
  return { ...progress, lessons: { ...progress.lessons, [lessonId]: lesson } };
}

/** Saves a quiz attempt. A failed retry never takes away an earlier pass. */
export function addAttempt(progress: Progress, attempt: Attempt, passed: boolean): Progress {
  const next = { ...progress, attempts: [...progress.attempts, attempt] };
  if (!passed || progress.lessons[attempt.lessonId]?.quizPassedAt) return next;
  return changeLesson(next, attempt.lessonId, { quizPassedAt: attempt.at });
}

/** Saves a mock exam result. Exams don't belong to a lesson, so no lesson changes. */
export function addExamAttempt(progress: Progress, attempt: Attempt): Progress {
  // The same exam can finish twice when it's open in two tabs.
  if (progress.attempts.some(({ id }) => id === attempt.id)) return progress;
  return { ...progress, attempts: [...progress.attempts, attempt] };
}

export function finishTask(progress: Progress, lessonId: string, at: string): Progress {
  if (progress.lessons[lessonId]?.taskDoneAt) return progress;
  return changeLesson(progress, lessonId, { taskDoneAt: at });
}

export function setChecked(progress: Progress, lessonId: string, checked: string[]): Progress {
  return changeLesson(progress, lessonId, { checked });
}

/**
 * Combines two sets of progress, such as a guest's and an account's.
 * Nothing finished on either side is lost, and merging twice changes nothing.
 */
export function mergeProgress(a: Progress, b: Progress): Progress {
  const lessons: Progress["lessons"] = { ...a.lessons };
  for (const [lessonId, theirs] of Object.entries(b.lessons)) {
    const ours = lessons[lessonId] ?? emptyLesson;
    lessons[lessonId] = settle({
      quizPassedAt: earliest(ours.quizPassedAt, theirs.quizPassedAt),
      taskDoneAt: earliest(ours.taskDoneAt, theirs.taskDoneAt),
      completedAt: earliest(ours.completedAt, theirs.completedAt),
      checked: [...new Set([...ours.checked, ...theirs.checked])],
    });
  }

  const attempts = new Map([...a.attempts, ...b.attempts].map((attempt) => [attempt.id, attempt]));

  return {
    lessons,
    attempts: [...attempts.values()].sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0)),
    lastLesson: newest(a.lastLesson, b.lastLesson),
    learnMode: newest(a.learnMode, b.learnMode),
  };
}

/**
 * What changed since the last save, in the same shape as Progress.
 * Null when there is nothing to save.
 */
export function changesSince(saved: Progress, now: Progress): Progress | null {
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const savedAttempts = new Set(saved.attempts.map((attempt) => attempt.id));
  const changes: Progress = {
    lessons: Object.fromEntries(Object.entries(now.lessons).filter(([id, lesson]) => !same(lesson, saved.lessons[id]))),
    attempts: now.attempts.filter((attempt) => !savedAttempts.has(attempt.id)),
    lastLesson: now.lastLesson,
    learnMode: now.learnMode,
  };
  const stateChanged = !same(now.lastLesson, saved.lastLesson) || !same(now.learnMode, saved.learnMode);
  const changed = stateChanged || changes.attempts.length > 0 || Object.keys(changes.lessons).length > 0;
  return changed ? changes : null;
}

function newest<T extends { at: string }>(a: T | null, b: T | null): T | null {
  if (!a || !b) return a ?? b;
  return b.at > a.at ? b : a;
}

export const isComplete = (progress: Progress, lessonId: string) => Boolean(progress.lessons[lessonId]?.completedAt);

/**
 * The lesson to offer next, given a cert's lesson ids in order: the last one
 * visited if it isn't finished, else the next unfinished one after it, else
 * the first unfinished one. Null when everything is complete.
 */
export function nextUp(progress: Progress, lessonIds: string[]): string | null {
  const start = Math.max(0, lessonIds.indexOf(progress.lastLesson?.lessonId ?? ""));
  const fromLast = [...lessonIds.slice(start), ...lessonIds.slice(0, start)];
  return fromLast.find((lessonId) => !isComplete(progress, lessonId)) ?? null;
}

/** Questions that were wrong the last time they were answered, with the option picked. */
export function missedQuestions(
  progress: Progress,
  lessonId: string,
  questions: { id: string; answer: string }[],
): { questionId: string; picked: string }[] {
  const latest: Answers = {};
  for (const attempt of progress.attempts) {
    if (attempt.lessonId === lessonId) Object.assign(latest, attempt.answers);
  }
  return questions.flatMap(({ id, answer }) => {
    const picked = latest[id];
    return picked !== undefined && picked !== answer ? [{ questionId: id, picked }] : [];
  });
}
