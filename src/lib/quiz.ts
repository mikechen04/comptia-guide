import type { Question } from "./content/schema";

/** Which option the user picked for each question: question id to option id. */
export type Answers = Record<string, string>;

export type QuizResult = { score: number; total: number; passed: boolean };

/** Passing is 80% or more. Written with whole numbers to avoid rounding errors. */
export function isPass(score: number, total: number): boolean {
  return total > 0 && score * 5 >= total * 4;
}

export function scoreQuiz(questions: Question[], answers: Answers): QuizResult {
  const score = questions.filter((question) => answers[question.id] === question.answer).length;
  return { score, total: questions.length, passed: isPass(score, questions.length) };
}
