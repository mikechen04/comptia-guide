import type { Metadata } from "next";
import { Leaderboard } from "@/components/leaderboard";

export const metadata: Metadata = { title: "Leaderboard", robots: { index: false } };

export default function LeaderboardPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-4xl font-bold tracking-tight">Leaderboard</h1>
      <p className="mt-4 text-lg text-muted">
        The top 50 people by XP. Passing a quiz earns 50 XP, a hands-on task 30, and finishing the lesson 20 more.
      </p>
      <Leaderboard />
    </div>
  );
}
