import type { TaskOf } from "./content/schema";

/** Each check returns the ids that are wrong. An empty list means the task is done. */
export function checkMatch(task: TaskOf<"match">, picks: Record<string, string>): string[] {
  return task.pairs.filter((pair) => picks[pair.id] !== pair.right).map((pair) => pair.id);
}

export function checkOrder(task: TaskOf<"order">, order: string[]): string[] {
  return task.steps.filter((step, index) => order[index] !== step.id).map((step) => step.id);
}

export function checkFillIn(task: TaskOf<"fill-in">, typed: Record<string, string>): string[] {
  const clean = (text: string) => text.trim().toLowerCase();
  return task.questions
    .filter((q) => !q.answers.some((answer) => clean(answer) === clean(typed[q.id] ?? "")))
    .map((q) => q.id);
}

/**
 * Mixes up a list the same way every time, so the server and the browser
 * render the same thing. Never returns the original order.
 */
export function mixUp<T>(items: T[]): T[] {
  const odd = items.filter((_, index) => index % 2 === 1);
  const even = items.filter((_, index) => index % 2 === 0);
  return [...odd.reverse(), ...even];
}
