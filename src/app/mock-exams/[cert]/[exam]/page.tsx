import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MockExam } from "@/components/exam/mock-exam";
import type { LessonLinks } from "@/components/exam/result";
import { getCerts, loadExams } from "@/lib/content/load";
import { lessonIdOf } from "@/lib/progress/progress";

type Props = { params: Promise<{ cert: string; exam: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getCerts().flatMap((cert) => loadExams(cert).map((exam) => ({ cert: cert.slug, exam: exam.slug })));
}

async function findExam(params: Props["params"]) {
  const slugs = await params;
  const cert = getCerts().find((c) => c.slug === slugs.cert) ?? notFound();
  const exam = loadExams(cert).find((e) => e.slug === slugs.exam) ?? notFound();
  return { cert, exam };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { cert, exam } = await findExam(params);
  return {
    title: `${exam.title}, ${cert.title}`,
    description: `A ${exam.minutes}-minute practice exam with ${exam.questions.length} original questions for ${cert.examCode}.`,
  };
}

export default async function MockExamPage({ params }: Props) {
  const { cert, exam } = await findExam(params);
  const lessons: LessonLinks = {};
  for (const { slug, title, objective, status } of cert.lessons) {
    if (status !== "planned") (lessons[objective] ??= []).push({ title, href: `/certs/${cert.slug}/${slug}` });
  }

  return (
    <>
      <Link href="/mock-exams" className="text-sm text-accent underline underline-offset-4">
        Mock Exams
      </Link>
      <h1 className="mt-4 text-4xl font-bold tracking-tight">
        {cert.title}: {exam.title}
      </h1>
      <p className="mt-3 text-lg text-muted">
        {exam.questions.length} questions, {exam.minutes} minutes. You need {exam.passingScore} out of 900 to pass.
      </p>
      {exam.status === "needs-review" && (
        <p className="mt-4 text-sm text-muted">
          <strong className="text-ink">Needs review.</strong> A person hasn&apos;t checked these questions yet, so they may
          have mistakes.
        </p>
      )}
      <MockExam
        examId={lessonIdOf(cert.slug, exam.slug)}
        exam={exam}
        domains={cert.domains.map(({ number, title }) => ({ number, title }))}
        lessons={lessons}
      />
    </>
  );
}
