"use client";

import Link from "next/link";
import { useState } from "react";
import { resetPassword } from "@/lib/account/account";
import { signInProblem } from "@/lib/account/sign-in-problem";
import { primaryButton } from "./button";
import { PasswordField } from "./password-field";

const heading = "text-4xl font-bold tracking-tight";

/** Password reset emails send people here with a one-time token in the URL. */
export function ResetPassword() {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [problem, setProblem] = useState("");

  async function save() {
    const token = new URLSearchParams(window.location.search).get("token_hash");
    if (!token) {
      setProblem("This link is incomplete. Open the one in your email again, or ask for a new one.");
      return;
    }
    setBusy(true);
    setProblem("");
    try {
      await resetPassword(token, password);
      setDone(true);
    } catch (error) {
      setProblem(signInProblem(error));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div role="status">
        <h1 className={heading}>Password changed</h1>
        <p className="mt-4 max-w-xl text-lg text-muted">
          You&apos;re signed in here. Your other devices will need the new password.
        </p>
        <Link href="/dashboard" className={`${primaryButton} mt-8`}>
          Go to dashboard
        </Link>
      </div>
    );
  }
  return (
    <div className="max-w-md">
      <h1 className={heading}>Choose a new password</h1>
      <form
        className="mt-8"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <PasswordField label="New password" value={password} onChange={setPassword} isNew />
        <button type="submit" disabled={busy} className={`${primaryButton} mt-6 w-full`}>
          Save new password
        </button>
      </form>
      <p role="alert" className={problem && "mt-5 text-wrong"}>
        {problem}
      </p>
      <p className="mt-6">
        <Link href="/forgot-password" className="text-accent underline underline-offset-4">
          Ask for a new link
        </Link>
      </p>
    </div>
  );
}
