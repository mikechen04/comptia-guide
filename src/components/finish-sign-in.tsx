"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { finishSignIn } from "@/lib/account/account";
import { primaryButton } from "./button";

/** Google and confirmation emails send people here with a one-time code in the URL. */
export function FinishSignIn() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("code");
    const done = code ? finishSignIn(code) : Promise.reject(new Error("No code in the URL"));
    done.then(
      () => router.replace("/dashboard"),
      () => setFailed(true),
    );
  }, [router]);

  if (!failed) return <p role="status">Signing you in…</p>;
  return (
    <>
      <h1 className="text-3xl font-bold">That sign-in didn&apos;t work</h1>
      <p className="mt-3 max-w-xl text-muted">
        The link may have expired, been used already, or been opened in a different browser from the one that asked for
        it. Your progress in this browser is safe.
      </p>
      <Link href="/login" className={`${primaryButton} mt-6`}>
        Try again
      </Link>
    </>
  );
}
