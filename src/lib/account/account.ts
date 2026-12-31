import type { SupabaseClient, User } from "@supabase/supabase-js";
import { eraseGuestProgress, removeProgress, removeRunningExams, userKey } from "../progress/store";
import { storeFeedback, type Feedback } from "./feedback";
import { loadLeaderboard, loadProfile, storeProfile, type LeaderboardRow, type Profile } from "./profile";
import { startSync, type Sync, type SyncStatus } from "./sync";
import { supabaseRemote } from "./supabase-remote";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** False when the Supabase keys aren't set. The site then runs in guest mode only. */
export const signInAvailable = Boolean(url && key);

export type Account =
  | { status: "guest" }
  /** The profile is null until the user makes one, and undefined if it hasn't loaded. */
  | { status: "signed-in"; email: string; sync: SyncStatus; profile: Profile | null | undefined };

const SESSION_KEY = "account-session";
const guest: Account = { status: "guest" };
let account: Account = guest;
const listeners = new Set<() => void>();

export const getAccount = () => account;
export const getServerAccount = () => guest;
export function subscribeAccount(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
function setAccount(next: Account) {
  account = next;
  listeners.forEach((listener) => listener());
}

let client: Promise<SupabaseClient> | null = null;
let current: { userId: string; sync?: Sync; stop: () => void } | null = null;

function open(supabase: SupabaseClient, user: User) {
  setAccount({ status: "signed-in", email: user.email ?? "", sync: "saving", profile: undefined });
  const opened: NonNullable<typeof current> = {
    userId: user.id,
    stop: () => {
      clearTimeout(timer);
      opened.sync?.stop();
    },
  };
  // Supabase can't make requests while it reports a sign-in, so start just after.
  const timer = setTimeout(() => {
    opened.sync = startSync(user.id, supabaseRemote(supabase, user.id), {
      onStatus: (sync) => {
        if (current === opened && account.status === "signed-in") setAccount({ ...account, sync });
      },
    });
    loadProfile(supabase, user.id).then(
      (profile) => {
        // Don't undo a profile that was saved while this was loading.
        if (current === opened && account.status === "signed-in" && account.profile === undefined) setAccount({ ...account, profile });
      },
      () => {}, // It stays undefined, and the account page says so.
    );
  });
  return opened;
}

/** Loads Supabase only when it's needed, so guests don't download it. */
function connect(): Promise<SupabaseClient> {
  if (!url || !key) return Promise.reject(new Error("Sign-in isn't set up"));
  return (client ??= import("@supabase/supabase-js").then(({ createClient }) => {
    const supabase = createClient(url, key, {
      auth: { flowType: "pkce", detectSessionInUrl: false, storageKey: SESSION_KEY },
    });
    supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      if (user?.id === current?.userId) return;
      current?.stop();
      current = null;
      setAccount(guest);
      if (user) current = open(supabase, user);
    });
    return supabase;
  }));
}

/** Picks up a saved sign-in when the page loads. */
export function resumeAccount() {
  try {
    if (signInAvailable && localStorage.getItem(SESSION_KEY)) void connect();
  } catch {
    // Storage is blocked, so there's no saved sign-in.
  }
}

export async function saveProfile(profile: Profile) {
  const supabase = await connect();
  const saving = current;
  if (!saving) throw new Error("Not signed in");
  await storeProfile(supabase, saving.userId, profile);
  if (current === saving && account.status === "signed-in") setAccount({ ...account, profile });
}

/** Erases all progress: the account's if signed in, or else the guest's in this browser. */
export async function eraseProgress() {
  if (account.status === "guest") return eraseGuestProgress();
  if (!current?.sync) throw new Error("The account is still opening");
  await current.sync.erase();
  removeRunningExams();
}

/** Deletes the account and everything saved with it, then signs this browser out. */
export async function deleteAccount() {
  const supabase = await connect();
  const leaving = current;
  if (!leaving) throw new Error("Not signed in");
  const { error } = await supabase.rpc("delete_account");
  if (error) throw error;
  // The account is gone, so there's nobody to sign out on the server. This clears the sign-in saved here.
  await supabase.auth.signOut({ scope: "local" }).catch(() => {});
  // Signing out keeps unsaved work for next time, but there is no next time.
  removeProgress(userKey(leaving.userId));
  removeRunningExams();
}

export async function getLeaderboard(): Promise<LeaderboardRow[]> {
  return loadLeaderboard(await connect());
}

/** Sends a mistake report or suggestion. Works without an account. */
export async function sendFeedback(feedback: Feedback) {
  await storeFeedback(await connect(), feedback);
}

const returnUrl = () => `${window.location.origin}/auth/callback`;

export async function signInWithGoogle() {
  const supabase = await connect();
  const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: returnUrl() } });
  if (error) throw error;
}

/** Google shows on the sign-in page only once it's turned on in Supabase. */
export async function googleIsOn(): Promise<boolean> {
  if (!url || !key) return false;
  try {
    const response = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
    return response.ok && Boolean((await response.json()).external?.google);
  } catch {
    return false;
  }
}

export async function signInWithPassword(email: string, password: string) {
  const supabase = await connect();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

/** Makes an account. It's ready right away unless Supabase is set to confirm emails first. */
export async function signUp(email: string, password: string): Promise<"signed-in" | "confirm-email"> {
  const supabase = await connect();
  const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: returnUrl() } });
  if (error) throw error;
  return data.session ? "signed-in" : "confirm-email";
}

let exchange: { code: string; done: Promise<void> } | null = null;

/** Finishes sign-in with the one-time code from Google or a confirmation email. */
export function finishSignIn(code: string): Promise<void> {
  // A code works once, and React may run effects twice in development.
  if (exchange?.code !== code) {
    const done = connect().then(async (supabase) => {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) throw error;
    });
    exchange = { code, done };
  }
  return exchange.done;
}

/** Emails a link to /reset-password. Supabase reports success even if there's no such account. */
export async function sendPasswordReset(email: string) {
  const supabase = await connect();
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) throw error;
}

let usedResetToken = "";

/** Signs in with the token from a reset email, then changes the password. Supabase signs out the account's other devices. */
export async function resetPassword(token: string, password: string) {
  const supabase = await connect();
  // A token works once, so a second try after a rejected password must not send it again.
  if (usedResetToken !== token) {
    const { error } = await supabase.auth.verifyOtp({ type: "recovery", token_hash: token });
    if (error) throw error;
    usedResetToken = token;
  }
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

export async function signOut() {
  await current?.sync?.flush();
  const supabase = await connect();
  // "local" signs out this browser only, not the user's other devices.
  await supabase.auth.signOut({ scope: "local" });
}
