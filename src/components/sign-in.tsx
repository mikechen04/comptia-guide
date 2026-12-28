"use client";

import Link from "next/link";
import { useState } from "react";
import { sendEmailLink, signInAvailable, signInWithGoogle, signOut } from "@/lib/account/account";
import { useAccount } from "@/lib/account/use-account";
import { AccountNote } from "./account-note";
import { primaryButton, secondaryButton } from "./button";

const heading = "text-4xl font-bold tracking-tight";

export function SignIn() {
  const account = useAccount();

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
  return account.status === "signed-in" ? <SignedIn email={account.email} /> : <SignInForm />;
}

function SignedIn({ email }: { email: string }) {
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
    </>
  );
}

function SignInForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [problem, setProblem] = useState("");

  async function attempt(action: () => Promise<void>) {
    setBusy(true);
    setProblem("");
    try {
      await action();
    } catch (error) {
      setProblem(error instanceof Error && error.message ? `That didn't work: ${error.message}` : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-md">
      <h1 className={heading}>Sign in</h1>
      <p className="mt-4 text-lg text-muted">
        Keep your progress on every device. Anything you&apos;ve done in this browser moves to your account.
      </p>

      <button type="button" disabled={busy} onClick={() => attempt(signInWithGoogle)} className={`${secondaryButton} mt-8 w-full`}>
        Continue with Google
      </button>

      <form
        className="mt-8 border-t border-line pt-8"
        onSubmit={(event) => {
          event.preventDefault();
          void attempt(async () => {
            await sendEmailLink(email.trim());
            setSentTo(email.trim());
          });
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
          className="mt-2 min-h-11 w-full rounded-md border border-control bg-surface px-3"
        />
        <button type="submit" disabled={busy} className={`${primaryButton} mt-4 w-full`}>
          Email me a sign-in link
        </button>
      </form>

      <p role="status" className="mt-5">
        {sentTo && `Check ${sentTo} for a sign-in link. Open it in this same browser.`}
      </p>
      <p role="alert" className="mt-2 text-wrong">
        {problem}
      </p>
    </div>
  );
}
