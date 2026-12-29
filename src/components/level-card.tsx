"use client";

import { useAccount } from "@/lib/account/use-account";
import { levelOf, xpOf } from "@/lib/level";
import { useProgress } from "@/lib/progress/use-progress";
import { Avatar } from "./avatar";

/** The user's picture, level and XP. Works for guests too, since XP comes from progress. */
export function LevelCard() {
  const account = useAccount();
  const profile = account.status === "signed-in" ? account.profile : null;
  const xp = xpOf(useProgress());
  const { level, title, frame, earned, needed } = levelOf(xp);
  const toGo = `${needed - earned} XP to level ${level + 1}`;

  return (
    <section aria-label="Your level" className="mt-8 flex items-center gap-5 rounded-lg border border-line bg-surface p-6">
      <Avatar name={profile?.displayName} picture={profile?.avatar} frame={frame} size="large" />
      <div className="min-w-0 flex-1">
        {profile && <p className="truncate text-muted">{profile.displayName}</p>}
        <p className="text-xl font-bold">
          Level {level}: {title}
        </p>
        <div
          role="progressbar"
          aria-label={`Progress to level ${level + 1}`}
          aria-valuemin={0}
          aria-valuemax={needed}
          aria-valuenow={earned}
          aria-valuetext={toGo}
          className="mt-3 h-2 overflow-hidden rounded-full bg-line"
        >
          <div className="h-full bg-accent" style={{ width: `${(earned / needed) * 100}%` }} />
        </div>
        <p className="mt-2 text-sm text-muted tabular-nums">
          {xp.toLocaleString("en-US")} XP. {toGo}.
        </p>
      </div>
    </section>
  );
}
