import type { SupabaseClient, User } from "@supabase/supabase-js";
import { startSync, type Sync, type SyncStatus } from "./sync";
import { supabaseRemote } from "./supabase-remote";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** False when the Supabase keys aren't set. The site then runs in guest mode only. */
export const signInAvailable = Boolean(url && key);

export type Account =
  | { status: "guest" }
  | { status: "signed-in"; email: string; sync: SyncStatus };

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
  setAccount({ status: "signed-in", email: user.email ?? "", sync: "saving" });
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

const returnUrl = () => `${window.location.origin}/auth/callback`;

export async function signInWithGoogle() {
  const supabase = await connect();
  const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: returnUrl() } });
  if (error) throw error;
}

export async function sendEmailLink(email: string) {
  const supabase = await connect();
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: returnUrl() } });
  if (error) throw error;
}

let exchange: { code: string; done: Promise<void> } | null = null;

/** Finishes sign-in with the one-time code from Google or the email link. */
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

export async function signOut() {
  await current?.sync?.flush();
  const supabase = await connect();
  // "local" signs out this browser only, not the user's other devices.
  await supabase.auth.signOut({ scope: "local" });
}
