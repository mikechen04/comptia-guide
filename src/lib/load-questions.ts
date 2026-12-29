import type { Question } from "./content/schema";

/** Gets the full quiz questions of one lesson or section quiz from /quizzes, which is built ahead of time. */
export async function loadQuestions(lessonId: string): Promise<Question[]> {
  const response = await fetch(`/quizzes/${lessonId}`);
  if (!response.ok) throw new Error(`Couldn't load the quiz for ${lessonId}`);
  return response.json();
}
