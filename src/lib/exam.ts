import type { ExamQuestion, ExamQuestionOf } from "./content/schema";
import type { Answers } from "./quiz";

/*
 * Each answer is saved as one short text, so exams fit the same storage as quizzes:
 *   choice: the picked option ids, such as "a,c"
 *   match:  each item and the pair whose answer was picked, such as "a:b,b:a"
 *   order:  the step ids from first to last, such as "c,a,b"
 *   simulation: each field and the option picked for it, such as "f1:b,f2:a"
 */

export const domainOf = (objective: string) => Number(objective.split(".")[0]);

const list = (answer = "") => (answer ? answer.split(",") : []);

/** Picks or drops an option. With one right answer, a new pick replaces the old one. */
export function pickOption(question: ExamQuestionOf<"choice">, answer: string | undefined, optionId: string): string {
  if (question.answers.length === 1) return optionId;
  const picked = list(answer);
  return (picked.includes(optionId) ? picked.filter((id) => id !== optionId) : [...picked, optionId]).sort().join(",");
}

export const pickedOptions = (answer: string | undefined) => list(answer);

/** The picked right-hand text for each pair id. */
export function pickedMatches(question: ExamQuestionOf<"match">, answer: string | undefined): Record<string, string> {
  const picks: Record<string, string> = {};
  for (const [left, right] of list(answer).map((part) => part.split(":"))) {
    const text = question.pairs.find((pair) => pair.id === right)?.right;
    if (left && text) picks[left] = text;
  }
  return picks;
}

export function matchAnswer(question: ExamQuestionOf<"match">, picks: Record<string, string>): string {
  return question.pairs
    .flatMap(({ id }) => {
      const right = question.pairs.find((pair) => pair.right === picks[id]);
      return right ? [`${id}:${right.id}`] : [];
    })
    .join(",");
}

export const orderAnswer = (stepIds: string[]) => stepIds.join(",");
/** Null until the steps have been moved. */
export const pickedOrder = (answer: string | undefined) => (answer ? list(answer) : null);

/** Every field of a simulation, screen by screen. */
export const fieldsOf = (question: ExamQuestionOf<"simulation">) => [
  ...question.screens.flatMap((screen) => screen.fields ?? []),
  ...(question.fields ?? []),
];

/** The picked option id for each field id. */
export const pickedFields = (answer: string | undefined): Record<string, string> =>
  Object.fromEntries(list(answer).map((part) => part.split(":")));

/** Always in the order of the fields, so the same picks give the same text. */
export const fieldsAnswer = (question: ExamQuestionOf<"simulation">, picks: Record<string, string>) =>
  fieldsOf(question)
    .flatMap(({ id }) => (picks[id] ? [`${id}:${picks[id]}`] : []))
    .join(",");

/** What a command prints, or null if this command line doesn't know it. Capitals and extra spaces don't matter. */
export function runCommand(commands: { run: string[]; output: string }[], typed: string): string | null {
  const tidy = (text: string) => text.trim().replace(/\s+/g, " ").toLowerCase();
  return commands.find((command) => command.run.some((run) => tidy(run) === tidy(typed)))?.output ?? null;
}

/** True once nothing is left to fill in, such as both picks of a "Choose two". */
export function isAnswered(question: ExamQuestion, answer: string | undefined): boolean {
  if (question.type === "choice") return list(answer).length === question.answers.length;
  if (question.type === "match") return Object.keys(pickedMatches(question, answer)).length === question.pairs.length;
  if (question.type === "simulation") return list(answer).length === fieldsOf(question).length;
  return Boolean(answer);
}

/** All or nothing: a question with several parts needs every part right. */
export function isRight(question: ExamQuestion, answer: string | undefined): boolean {
  if (question.type === "choice") return list(answer).sort().join() === [...question.answers].sort().join();
  if (question.type === "match") {
    const picks = pickedMatches(question, answer);
    return question.pairs.every((pair) => picks[pair.id] === pair.right);
  }
  if (question.type === "simulation") return pointsFor(question, answer) === pointsOf(question);
  return answer === orderAnswer(question.steps.map((step) => step.id));
}

/** What a question is worth: a point per field in a simulation, else one. */
export const pointsOf = (question: ExamQuestion) => (question.type === "simulation" ? fieldsOf(question).length : 1);

/** The points an answer earns. Only simulations give part of their points, as CompTIA says its own may. */
export function pointsFor(question: ExamQuestion, answer: string | undefined): number {
  if (question.type !== "simulation") return isRight(question, answer) ? 1 : 0;
  const picks = pickedFields(answer);
  return fieldsOf(question).filter((field) => picks[field.id] === field.answer).length;
}

/** An exam made of performance-based questions. */
export const isPbqExam = (questions: ExamQuestion[]) => questions.every((question) => question.type === "simulation");

/**
 * Places a result on CompTIA's scale of 100 to 900. CompTIA doesn't publish how
 * it does this, so this is a straight line: none right is 100, all right is 900.
 */
export function scaledScore(score: number, total: number): number {
  return total > 0 ? Math.floor(100 + (800 * score) / total) : 100;
}

export function scoreExam(questions: ExamQuestion[], answers: Answers) {
  let [score, total] = [0, 0];
  const byDomain = new Map<number, { score: number; total: number }>();
  for (const question of questions) {
    const domain = byDomain.get(domainOf(question.objective)) ?? { score: 0, total: 0 };
    const earned = pointsFor(question, answers[question.id]);
    domain.total += pointsOf(question);
    domain.score += earned;
    total += pointsOf(question);
    score += earned;
    byDomain.set(domainOf(question.objective), domain);
  }
  return { score, total, byDomain };
}

/** Shuffles a list. The same seed always gives the same order, so nothing extra needs saving. */
export function shuffle<T>(items: T[], seed: string): T[] {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  const random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/** Mixes the questions, with multiple choice last. */
export function questionOrder(questions: ExamQuestion[], seed: string): ExamQuestion[] {
  const mixed = shuffle(questions, seed);
  return [...mixed.filter((q) => q.type !== "choice"), ...mixed.filter((q) => q.type === "choice")];
}

/** "1:05:09" or "4:30" */
export function clock(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const two = (n: number) => String(n).padStart(2, "0");
  const minutes = Math.floor(seconds / 60);
  return minutes < 60
    ? `${minutes}:${two(seconds % 60)}`
    : `${Math.floor(minutes / 60)}:${two(minutes % 60)}:${two(seconds % 60)}`;
}
