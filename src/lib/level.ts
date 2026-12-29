import type { Progress } from "./progress/progress";

/** XP for each part of a lesson, 100 in all. A section quiz has only the quiz part. The leaderboard's SQL uses the same amounts. */
const QUIZ_XP = 50;
const TASK_XP = 30;
const COMPLETE_XP = 20;

/** XP comes from saved progress, so there's no separate score to store or lose. */
export function xpOf(progress: Progress): number {
  return Object.values(progress.lessons).reduce(
    (xp, lesson) =>
      xp +
      (lesson.quizPassedAt ? QUIZ_XP : 0) +
      (lesson.taskDoneAt ? TASK_XP : 0) +
      (lesson.completedAt ? COMPLETE_XP : 0),
    0,
  );
}

/** Total XP needed to reach a level: 0, 100, 300, 600, 1000... Each level takes 100 more than the last. */
const xpForLevel = (level: number) => 50 * level * (level - 1);

/** Titles and picture frames, from the highest level down. They're for show and unlock nothing. */
const tiers = [
  { from: 12, title: "A+ Legend", frame: "border-fuchsia-600 dark:border-fuchsia-400" },
  { from: 10, title: "Systems Pro", frame: "border-amber-500 dark:border-amber-400" },
  { from: 8, title: "Network Tamer", frame: "border-rose-600 dark:border-rose-400" },
  { from: 6, title: "Bench Tech", frame: "border-sky-600 dark:border-sky-400" },
  { from: 4, title: "Help Desk Hero", frame: "border-accent" },
  { from: 2, title: "Cable Runner", frame: "border-control" },
  { from: 1, title: "New Hire", frame: "border-line" },
];

export type Level = { level: number; title: string; frame: string; earned: number; needed: number };

/** The level for an amount of XP. `earned` of `needed` is how far it is to the next one. */
export function levelOf(xp: number): Level {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level++;
  const { title, frame } = tiers.find((tier) => level >= tier.from)!;
  return { level, title, frame, earned: xp - xpForLevel(level), needed: xpForLevel(level + 1) - xpForLevel(level) };
}
