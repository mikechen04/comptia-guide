import type { SupabaseClient } from "@supabase/supabase-js";

export type Profile = {
  displayName: string;
  /** A small JPEG as a data URL, or null for the default picture. */
  avatar: string | null;
  showOnLeaderboard: boolean;
};

export type LeaderboardRow = { place: number; displayName: string; avatar: string | null; xp: number; isYou: boolean };

export const NAME_MIN = 2;
export const NAME_MAX = 20;
/** Invisible characters, which could make a name look like someone else's. The database checks this too. */
const invisible = /[\u0001-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]/;

/** What's wrong with a display name, or null if it's fine. */
export function nameProblem(name: string): string | null {
  const length = [...name].length;
  if (length < NAME_MIN || length > NAME_MAX) return `Use ${NAME_MIN} to ${NAME_MAX} characters for your name.`;
  return invisible.test(name) ? "Your name has a hidden character in it. Try typing it again." : null;
}

export function profileProblem(error: unknown): string {
  // Postgres's code for breaking a "must be unique" rule.
  if ((error as { code?: string } | null)?.code === "23505") return "Someone already has that name. Try another.";
  return "Your profile didn't save. Check your connection and try again.";
}

export async function loadProfile(supabase: SupabaseClient, userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("display_name, avatar, show_on_leaderboard")
    .eq("user_id", userId)
    .maybeSingle<{ display_name: string; avatar: string | null; show_on_leaderboard: boolean }>();
  if (error) throw error;
  return data && { displayName: data.display_name, avatar: data.avatar, showOnLeaderboard: data.show_on_leaderboard };
}

export async function storeProfile(supabase: SupabaseClient, userId: string, profile: Profile): Promise<void> {
  const { error } = await supabase.from("profiles").upsert({
    user_id: userId,
    display_name: profile.displayName,
    avatar: profile.avatar,
    show_on_leaderboard: profile.showOnLeaderboard,
  });
  if (error) throw error;
}

export async function loadLeaderboard(supabase: SupabaseClient): Promise<LeaderboardRow[]> {
  const { data, error } = await supabase.rpc("leaderboard");
  if (error) throw error;
  type Row = { place: number; display_name: string; avatar: string | null; xp: number; is_you: boolean };
  return (data as Row[]).map((row) => ({
    place: row.place,
    displayName: row.display_name,
    avatar: row.avatar,
    xp: row.xp,
    isYou: row.is_you,
  }));
}
