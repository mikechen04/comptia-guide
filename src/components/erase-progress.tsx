"use client";

import { useState } from "react";
import { eraseProgress } from "@/lib/account/account";
import { useAccount } from "@/lib/account/use-account";
import { ConfirmButton } from "./confirm-button";

export function EraseProgress() {
  const signedIn = useAccount().status === "signed-in";
  const [erased, setErased] = useState(false);

  return (
    <section className="mt-16 border-t border-line pt-8" aria-labelledby="erase">
      <h2 id="erase" className="text-2xl font-bold">
        Start over
      </h2>
      <p className="mt-2 text-muted">Erase all your progress and begin again from the first lesson.</p>
      <ConfirmButton
        action="Erase all progress"
        question="Erase all your progress?"
        failed="Your progress wasn't erased. Check your connection and try again."
        onConfirm={async () => {
          setErased(false);
          await eraseProgress();
          setErased(true);
        }}
      >
        <p>
          This removes your finished lessons, lab steps, quiz and exam results, missed questions, XP and level
          {signedIn ? " on every device. Your account and profile stay." : " from this browser."}
        </p>
        <p className="mt-3">You can&apos;t undo this.</p>
      </ConfirmButton>
      <p role="status" className={erased ? "mt-4 text-accent" : ""}>
        {erased && "Your progress is erased."}
      </p>
    </section>
  );
}
