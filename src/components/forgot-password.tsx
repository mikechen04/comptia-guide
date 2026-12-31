"use client";

import Link from "next/link";
import { useState } from "react";
import { sendPasswordReset } from "@/lib/account/account";
import { signInProblem } from "@/lib/account/sign-in-problem";
import { primaryButton } from "./button";
import { field } from "./field";

/** Asks for an email address and sends a reset link to it. */
export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [problem, setProblem] = useState("");

  async function send() {
    const address = email.trim();
    setBusy(true);
    setSentTo("");
    setProblem("");
    try {
      await sendPasswordReset(address);
      setSentTo(address);
    } catch (error) {
      setProblem(signInProblem(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-md">
      <h1 className="text-4xl font-bold tracking-tight">Reset your password</h1>
      <p className="mt-4 text-lg text-muted">Enter your account&apos;s email, and we&apos;ll send you a link to choose a new password.</p>

      <form
        className="mt-8"
        onSubmit={(event) => {
          event.preventDefault();
          void send();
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
        <button type="submit" disabled={busy} className={`${primaryButton} mt-6 w-full`}>
          Send reset link
        </button>
      </form>

      {/* Never says whether the account exists, so nobody can use this page to find out who has one. */}
      <p role="status" className={sentTo && "mt-5"}>
        {sentTo &&
          `If ${sentTo} has an account, a reset link is on its way. If it doesn't arrive in a few minutes, check your spam folder, and check that this is the address you signed up with.`}
      </p>
      <p role="alert" className={problem && "mt-5 text-wrong"}>
        {problem}
      </p>

      <p className="mt-6">
        <Link href="/login" className="text-accent underline underline-offset-4">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
