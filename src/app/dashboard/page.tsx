import type { Metadata } from "next";
import { AccountNote } from "@/components/account-note";
import { Dashboard, type DashboardCert } from "@/components/dashboard";
import { EraseProgress } from "@/components/erase-progress";
import { LevelCard } from "@/components/level-card";
import { getCerts } from "@/lib/content/load";
import { loadAnswerKeys } from "@/lib/content/practice";
import { lessonIdOf } from "@/lib/progress/progress";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

export default function DashboardPage() {
  const certs: DashboardCert[] = getCerts().map((cert) => ({
    slug: cert.slug,
    title: cert.title,
    lessons: cert.lessons.map((lesson) => ({
      id: lessonIdOf(cert.slug, lesson.slug),
      title: lesson.title,
      written: lesson.status !== "planned",
    })),
    domains: cert.domains.map(({ number, title }) => ({ number, title })),
    keys: loadAnswerKeys(cert),
  }));

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">Dashboard</h1>
      <AccountNote />
      <LevelCard />
      <Dashboard certs={certs} />
      <EraseProgress />
    </>
  );
}
