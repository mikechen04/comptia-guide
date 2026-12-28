"use client";

import Link from "next/link";
import { useEffect } from "react";
import { resumeAccount, signInAvailable } from "@/lib/account/account";
import { useAccount } from "@/lib/account/use-account";

/** The header link to sign in or manage the account. Also restores a saved sign-in. */
export function AccountLink() {
  const account = useAccount();
  useEffect(resumeAccount, []);

  if (!signInAvailable) return null;
  return (
    <Link href="/login" className="py-2.5 text-muted hover:text-ink">
      {account.status === "signed-in" ? "Account" : "Sign in"}
    </Link>
  );
}
