import type { PracticeQuestion } from "./review";

const loaded = new Map<string, Promise<PracticeQuestion[]>>();

/** Gets the full questions of one quiz or mock exam from /quizzes, which is built ahead of time. */
export function loadQuestions(quizId: string): Promise<PracticeQuestion[]> {
  const known = loaded.get(quizId);
  if (known) return known;
  const loading = fetch(`/quizzes/${quizId}`).then((response) => {
    if (!response.ok) throw new Error(`Couldn't load the questions for ${quizId}`);
    return response.json() as Promise<PracticeQuestion[]>;
  });
  loaded.set(quizId, loading);
  loading.catch(() => loaded.delete(quizId)); // So that trying again asks for it again.
  return loading;
}
