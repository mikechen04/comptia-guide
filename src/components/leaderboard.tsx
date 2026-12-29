"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getLeaderboard, signInAvailable } from "@/lib/account/account";
import type { LeaderboardRow } from "@/lib/account/profile";
import { useAccount } from "@/lib/account/use-account";
import { levelOf } from "@/lib/level";
import { Avatar } from "./avatar";

const link = "text-accent underline underline-offset-4";

export function Leaderboard() {
  const account = useAccount();
  const [rows, setRows] = useState<LeaderboardRow[] | "failed" | null>(null);

  // Loads again after signing in or out, since that changes which row is "you".
  useEffect(() => {
    if (!signInAvailable) return;
    let current = true;
    getLeaderboard().then(
      (loaded) => current && setRows(loaded),
      () => current && setRows("failed"),
    );
    return () => {
      current = false;
    };
  }, [account.status]);

  if (!signInAvailable) {
    return <p className="mt-10 text-muted">The leaderboard needs accounts, which aren&apos;t set up on this site yet.</p>;
  }
  const loaded = Array.isArray(rows) ? rows : null;

  return (
    <>
      {account.status === "guest" ? (
        <p className="mt-3 text-muted">
          <Link href="/login" className={link}>
            Sign in
          </Link>{" "}
          to join.
        </p>
      ) : (
        account.profile !== undefined &&
        !account.profile?.showOnLeaderboard && (
          <p className="mt-3 text-muted">
            You&apos;re not on here. You can join from{" "}
            <Link href="/login" className={link}>
              your account
            </Link>
            .
          </p>
        )
      )}

      <div role="status">
        {!rows && <p className="mt-10 text-muted">Loading…</p>}
        {rows === "failed" && <p className="mt-10 text-muted">The leaderboard didn&apos;t load. Try again later.</p>}
        {loaded?.length === 0 && <p className="mt-10 text-muted">Nobody has joined yet. You could be first.</p>}
      </div>

      {loaded && loaded.length > 0 && (
        <table className="mt-10 w-full text-left">
          <thead className="text-sm text-muted">
            <tr className="border-b border-line">
              <th scope="col" className="w-12 py-2 font-normal">
                Place
              </th>
              <th scope="col" className="px-3 py-2 font-normal">
                Name
              </th>
              <th scope="col" className="py-2 text-right font-normal">
                XP
              </th>
            </tr>
          </thead>
          <tbody>
            {loaded.map((row) => {
              const { level, title, frame } = levelOf(row.xp);
              return (
                // Names are unique.
                <tr key={row.displayName} className={`border-b border-line ${row.isYou ? "bg-surface" : ""}`}>
                  <td className="py-3 pl-2 font-semibold tabular-nums">{row.place}</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={row.displayName} picture={row.avatar} frame={frame} />
                      <div className="min-w-0">
                        <p className="font-semibold wrap-anywhere">
                          <bdi>{row.displayName}</bdi>
                          {row.isYou && <span className="text-accent"> (you)</span>}
                        </p>
                        <p className="text-sm text-muted">
                          Level {level}: {title}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-2 text-right tabular-nums">{row.xp.toLocaleString("en-US")}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </>
  );
}
