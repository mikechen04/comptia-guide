import type { SupabaseClient } from "@supabase/supabase-js";

export type Feedback = {
  kind: "mistake" | "suggestion";
  message: string;
  /** The path it was sent from. */
  page: string;
  /** Set when it's about one question. */
  questionId?: string;
};

// The database checks these too.
export const MESSAGE_MIN = 3;
export const MESSAGE_MAX = 2000;

export async function storeFeedback(supabase: SupabaseClient, { kind, message, page, questionId }: Feedback): Promise<void> {
  const { error } = await supabase.rpc("send_feedback", { kind, message, page, question_id: questionId ?? null });
  if (error) throw error;
}

export function feedbackProblem(error: unknown): string {
  if ((error as { code?: string } | null)?.code === "PT429") return "Too many messages were sent lately. Try again in an hour or so.";
  return "That didn't send. Check your connection and try again.";
}
