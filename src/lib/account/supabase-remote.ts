import type { SupabaseClient } from "@supabase/supabase-js";
import type { Attempt, Progress } from "../progress/progress";
import type { Remote } from "./sync";

type LessonRow = {
  lesson_id: string;
  quiz_passed_at: string | null;
  task_done_at: string | null;
  completed_at: string | null;
  checked: string[];
};
type AttemptRow = Omit<Attempt, "lessonId" | "at"> & { lesson_id: string; attempted_at: string };
type StateRow = {
  last_lesson_id: string | null;
  last_lesson_at: string | null;
  learn_mode: "watch" | "read" | null;
  learn_mode_at: string | null;
  erased_at: string | null;
};

/** Supabase returns at most this many rows at a time. */
const PAGE = 1000;

/** Postgres writes times as "+00:00". The app compares times as text, so use one format. */
const iso = (time: string) => new Date(time).toISOString();
const isoOrNull = (time: string | null) => (time ? iso(time) : null);

export function supabaseRemote(supabase: SupabaseClient, userId: string): Remote {
  async function allRows<T>(table: string, columns: string, orderBy: string): Promise<T[]> {
    const rows: T[] = [];
    for (;;) {
      const { data, error } = await supabase
        .from(table)
        .select(columns)
        .eq("user_id", userId)
        .order(orderBy)
        .range(rows.length, rows.length + PAGE - 1)
        .overrideTypes<T[], { merge: false }>();
      if (error) throw error;
      rows.push(...data);
      if (data.length < PAGE) return rows;
    }
  }

  return {
    async load() {
      const [lessons, attempts, state] = await Promise.all([
        allRows<LessonRow>("lesson_progress", "lesson_id, quiz_passed_at, task_done_at, completed_at, checked", "lesson_id"),
        allRows<AttemptRow>("quiz_attempts", "id, lesson_id, attempted_at, score, total, answers", "id"),
        supabase
          .from("user_state")
          .select("last_lesson_id, last_lesson_at, learn_mode, learn_mode_at, erased_at")
          .eq("user_id", userId)
          .maybeSingle<StateRow>(),
      ]);
      if (state.error) throw state.error;
      const row = state.data;

      return {
        lessons: Object.fromEntries(
          lessons.map((lesson) => [
            lesson.lesson_id,
            {
              quizPassedAt: isoOrNull(lesson.quiz_passed_at),
              taskDoneAt: isoOrNull(lesson.task_done_at),
              completedAt: isoOrNull(lesson.completed_at),
              checked: lesson.checked,
            },
          ]),
        ),
        attempts: attempts.map(({ lesson_id, attempted_at, ...rest }) => ({ ...rest, lessonId: lesson_id, at: iso(attempted_at) })),
        lastLesson:
          row?.last_lesson_id && row.last_lesson_at ? { lessonId: row.last_lesson_id, at: iso(row.last_lesson_at) } : null,
        learnMode: row?.learn_mode && row.learn_mode_at ? { mode: row.learn_mode, at: iso(row.learn_mode_at) } : null,
        erasedAt: isoOrNull(row?.erased_at ?? null),
      } satisfies Progress;
    },

    async save(changes) {
      // This goes first, because it also tells us if another device erased the account.
      const state = await supabase
        .from("user_state")
        .upsert({
          user_id: userId,
          last_lesson_id: changes.lastLesson?.lessonId ?? null,
          last_lesson_at: changes.lastLesson?.at ?? null,
          learn_mode: changes.learnMode?.mode ?? null,
          learn_mode_at: changes.learnMode?.at ?? null,
        })
        .select("erased_at")
        .single<Pick<StateRow, "erased_at">>();
      if (state.error) throw state.error;
      const erasedAt = isoOrNull(state.data.erased_at);
      if ((erasedAt ?? "") > (changes.erasedAt ?? "")) return erasedAt;

      const lessons = Object.entries(changes.lessons).map(([lessonId, lesson]) => ({
        user_id: userId,
        lesson_id: lessonId,
        quiz_passed_at: lesson.quizPassedAt,
        task_done_at: lesson.taskDoneAt,
        completed_at: lesson.completedAt,
        checked: lesson.checked,
      }));
      const attempts = changes.attempts.map(({ lessonId, at, ...rest }) => ({
        ...rest,
        user_id: userId,
        lesson_id: lessonId,
        attempted_at: at,
      }));

      const results = await Promise.all([
        lessons.length > 0 && supabase.from("lesson_progress").upsert(lessons),
        attempts.length > 0 &&
          supabase.from("quiz_attempts").upsert(attempts, { onConflict: "user_id,id", ignoreDuplicates: true }),
      ]);
      for (const result of results) if (result && result.error) throw result.error;
      return erasedAt;
    },

    async erase(at) {
      const { data, error } = await supabase.rpc("erase_progress", { at });
      if (error) throw error;
      return iso(data as string);
    },
  };
}
