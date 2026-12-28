import type { Metadata } from "next";
import { AccountNote } from "@/components/account-note";
import { Dashboard, type DashboardCert } from "@/components/dashboard";
import { getCerts, loadLessonContent } from "@/lib/content/load";
import { lessonIdOf } from "@/lib/progress/progress";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  const certs: DashboardCert[] = getCerts().map((cert) => ({
    slug: cert.slug,
    title: cert.title,
    lessons: cert.lessons.map((lesson) => ({
      id: lessonIdOf(cert.slug, lesson.slug),
      title: lesson.title,
      written: lesson.status !== "planned",
      questions: lesson.status === "planned" ? [] : loadLessonContent(cert.slug, lesson.slug).quiz.questions,
    })),
  }));

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">Dashboard</h1>
      <AccountNote />
      <Dashboard certs={certs} />
    </>
  );
}
