"use client";

import Link from "next/link";
import { useEffect } from "react";
import { resumeAccount, signInAvailable } from "@/lib/account/account";
import { useAccount } from "@/lib/account/use-account";
import { levelOf, xpOf } from "@/lib/level";
import { useProgress } from "@/lib/progress/use-progress";
import { Avatar } from "./avatar";

/** The header link to sign in or manage the account. Also restores a saved sign-in. */
export function AccountLink() {
  const account = useAccount();
  const xp = xpOf(useProgress());
  useEffect(resumeAccount, []);

  if (!signInAvailable) return null;
  if (account.status === "signed-in") {
    return (
      <Link href="/login" aria-label="Account" className="rounded-full hover:opacity-80">
        <Avatar name={account.profile?.displayName} picture={account.profile?.avatar} frame={levelOf(xp).frame} />
      </Link>
    );
  }
  return (
    <Link href="/login" className="py-2.5 text-muted hover:text-ink">
      Sign in
    </Link>
  );
}
