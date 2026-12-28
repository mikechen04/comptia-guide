"use client";

import Link from "next/link";
import { signInAvailable } from "@/lib/account/account";
import { useAccount } from "@/lib/account/use-account";

/** Tells the user where their progress is saved. */
export function AccountNote() {
  const account = useAccount();

  if (account.status === "signed-in") {
    return (
      <p role="status" className="mt-3 text-muted">
        {account.sync === "error"
          ? "Couldn't reach your account. Your progress is safe in this browser, and it will save again soon."
          : account.sync === "saving"
            ? "Saving to your account…"
            : "Saved to your account."}
      </p>
    );
  }
  return (
    <p role="status" className="mt-3 text-muted">
      Your progress is saved in this browser.
      {signInAvailable && (
        <>
          {" "}
          <Link href="/login" className="text-accent underline underline-offset-4">
            Sign in
          </Link>{" "}
          to use it on other devices.
        </>
      )}
    </p>
  );
}
