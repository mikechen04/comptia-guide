import type { Metadata } from "next";
import { AccountNote } from "@/components/account-note";
import { Dashboard, type DashboardCert } from "@/components/dashboard";
import { EraseProgress } from "@/components/erase-progress";
import { LevelCard } from "@/components/level-card";
import { getCerts, loadLessonContent, loadSectionQuizzes } from "@/lib/content/load";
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
      // Just the answer keys. The full questions load in the browser for lessons with mistakes.
      answers:
        lesson.status === "planned"
          ? []
          : loadLessonContent(cert.slug, lesson.slug).quiz.questions.map(({ id, answer }) => ({ id, answer })),
    })),
    sectionQuizzes: loadSectionQuizzes(cert).map(({ domain, quiz }) => ({
      id: lessonIdOf(cert.slug, quiz.slug),
      title: `${domain.title} section`,
      answers: quiz.questions.map(({ id, answer }) => ({ id, answer })),
    })),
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
