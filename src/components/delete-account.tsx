"use client";

import Link from "next/link";
import { deleteAccount } from "@/lib/account/account";
import { ConfirmButton } from "./confirm-button";

export function DeleteAccount({ onDeleted }: { onDeleted: () => void }) {
  return (
    <section className="mt-14 border-t border-line pt-8" aria-labelledby="delete-account">
      <h2 id="delete-account" className="text-2xl font-bold">
        Delete account
      </h2>
      <p className="mt-2 max-w-xl text-muted">
        Deletes your account and everything saved with it. If you only want to start over, you can{" "}
        <Link href="/dashboard#erase" className="text-accent underline underline-offset-4">
          erase your progress
        </Link>{" "}
        instead.
      </p>
      <ConfirmButton
        action="Delete account"
        question="Delete your account?"
        typeToConfirm="delete"
        failed="Your account wasn't deleted. Check your connection and try again."
        onConfirm={async () => {
          await deleteAccount();
          onDeleted();
        }}
      >
        <p>
          This deletes your sign-in, progress, profile, picture, and any reports and suggestions you sent while signed in.
          It also takes you off the leaderboard. You can&apos;t undo this.
        </p>
      </ConfirmButton>
    </section>
  );
}
