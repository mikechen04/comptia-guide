"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { googleIsOn, signInAvailable, signInWithGoogle, signInWithPassword, signOut, signUp } from "@/lib/account/account";
import type { Profile } from "@/lib/account/profile";
import { signInProblem } from "@/lib/account/sign-in-problem";
import { useAccount } from "@/lib/account/use-account";
import { AccountNote } from "./account-note";
import { primaryButton, secondaryButton } from "./button";
import { DeleteAccount } from "./delete-account";
import { ProfileForm } from "./profile-form";

const heading = "text-4xl font-bold tracking-tight";
const field = "mt-2 min-h-11 w-full rounded-md border border-control bg-surface px-3";

export function SignIn() {
  const account = useAccount();
  const [deleted, setDeleted] = useState(false);

  if (!signInAvailable) {
    return (
      <>
        <h1 className={heading}>Sign in</h1>
        <p className="mt-4 max-w-xl text-lg text-muted">
          Accounts aren&apos;t set up on this site yet. You can still use everything, and your progress is saved in this
          browser.
        </p>
        <Link href="/dashboard" className={`${primaryButton} mt-8`}>
          Go to dashboard
        </Link>
      </>
    );
  }
  if (account.status === "signed-in") {
    return <SignedIn email={account.email} profile={account.profile} onDeleted={() => setDeleted(true)} />;
  }
  return (
    <>
      <p role="status" className={deleted ? "mb-8 text-lg text-accent" : ""}>
        {deleted && "Your account is deleted, along with everything saved in it."}
      </p>
      <SignInForm />
    </>
  );
}

type SignedInProps = { email: string; profile: Profile | null | undefined; onDeleted: () => void };

function SignedIn({ email, profile, onDeleted }: SignedInProps) {
  const [busy, setBusy] = useState(false);

  async function leave() {
    setBusy(true);
    await signOut().finally(() => setBusy(false));
  }

  return (
    <>
      <h1 className={heading}>Your account</h1>
      <p className="mt-4 text-lg">Signed in as {email}</p>
      <AccountNote />
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/dashboard" className={primaryButton}>
          Go to dashboard
        </Link>
        <button type="button" onClick={leave} disabled={busy} className={secondaryButton}>
          Sign out
        </button>
      </div>

      <section className="mt-14" aria-labelledby="profile">
        <h2 id="profile" className="text-2xl font-bold">
          Profile
        </h2>
        {profile === undefined ? (
          <p className="mt-3 text-muted">Your profile hasn&apos;t loaded. If this stays here, reload the page.</p>
        ) : (
          <ProfileForm saved={profile} />
        )}
      </section>

      <DeleteAccount onDeleted={onDeleted} />
    </>
  );
}

function SignInForm() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [google, setGoogle] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmAt, setConfirmAt] = useState("");
  const [problem, setProblem] = useState("");

  useEffect(() => {
    let current = true;
    void googleIsOn().then((on) => current && setGoogle(on));
    return () => {
      current = false;
    };
  }, []);

  async function attempt(action: () => Promise<void>) {
    setBusy(true);
    setProblem("");
    setConfirmAt("");
    try {
      await action();
    } catch (error) {
      setProblem(signInProblem(error));
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    const address = email.trim();
    if (creating && (await signUp(address, password)) === "confirm-email") {
      setConfirmAt(address);
      return;
    }
    if (!creating) await signInWithPassword(address, password);
    router.push("/dashboard");
  }

  function switchMode() {
    setCreating(!creating);
    setProblem("");
    setConfirmAt("");
  }

  return (
    <div className="max-w-md">
      <h1 className={heading}>{creating ? "Create an account" : "Sign in"}</h1>
      <p className="mt-4 text-lg text-muted">
        Keep your progress on every device. Anything you&apos;ve done in this browser moves to your account.
      </p>

      <form
        className="mt-8"
        onSubmit={(event) => {
          event.preventDefault();
          void attempt(submit);
        }}
      >
        <label htmlFor="email" className="font-semibold">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={field}
        />

        <label htmlFor="password" className="mt-5 block font-semibold">
          Password
        </label>
        <input
          id="password"
          type={showPassword ? "text" : "password"}
          required
          minLength={creating ? 8 : undefined}
          autoComplete={creating ? "new-password" : "current-password"}
          autoCapitalize="off"
          spellCheck={false}
          aria-describedby={creating ? "password-help" : undefined}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className={field}
        />
        <label className="mt-3 flex w-fit items-center gap-2.5 text-muted">
          <input
            type="checkbox"
            checked={showPassword}
            onChange={(event) => setShowPassword(event.target.checked)}
            className="size-4 accent-accent"
          />
          Show password
        </label>
        {creating && (
          <p id="password-help" className="mt-3 text-muted">
            Use at least 8 characters, and save it somewhere safe. This site can&apos;t reset a forgotten password yet.
          </p>
        )}

        <button type="submit" disabled={busy} className={`${primaryButton} mt-6 w-full`}>
          {creating ? "Create account" : "Sign in"}
        </button>
      </form>

      <p role="status" className={confirmAt && "mt-5"}>
        {confirmAt && `Check ${confirmAt} for a confirmation link. Open it in this same browser.`}
      </p>
      <p role="alert" className={problem && "mt-5 text-wrong"}>
        {problem}
      </p>

      <p className="mt-6">
        {creating ? "Already have an account?" : "New here?"}{" "}
        <button type="button" onClick={switchMode} className="min-h-11 text-accent underline underline-offset-4">
          {creating ? "Sign in" : "Create an account"}
        </button>
      </p>

      {google && (
        <div className="mt-6 border-t border-line pt-8">
          <button type="button" disabled={busy} onClick={() => attempt(signInWithGoogle)} className={`${secondaryButton} w-full`}>
            Continue with Google
          </button>
        </div>
      )}

      <p className="mt-8 text-sm text-muted">
        Read the <LegalLink href="/terms">terms of service</LegalLink> and{" "}
        <LegalLink href="/privacy">privacy policy</LegalLink>.
      </p>
    </div>
  );
}

function LegalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-accent underline underline-offset-4">
      {children}
    </Link>
  );
}
