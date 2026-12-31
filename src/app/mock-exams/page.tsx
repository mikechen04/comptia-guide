import type { Metadata } from "next";
import Link from "next/link";
import { BestScore } from "@/components/exam/past-attempts";
import { getCerts, loadExams } from "@/lib/content/load";
import type { Cert, Exam } from "@/lib/content/schema";
import { isPbqExam } from "@/lib/exam";
import { lessonIdOf } from "@/lib/progress/progress";

export const metadata: Metadata = {
  title: "CompTIA A+ Mock Exams",
  description: "Timed practice exams and performance-based questions (PBQs) for the CompTIA A+, with explanations for every answer.",
};

export default function MockExamsPage() {
  const certs = getCerts()
    .map((cert) => ({ cert, exams: loadExams(cert) }))
    .filter(({ exams }) => exams.length > 0);

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">Mock Exams</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">
        Timed practice for the real exam. Full mock exams have the same length, topic mix and passing score. PBQ exams
        are shorter and only have hands-on tasks. The questions are original. They aren&apos;t real exam questions.
      </p>
      {certs.map(({ cert, exams }) => (
        <section key={cert.slug} className="mt-14" aria-labelledby={cert.slug}>
          <h2 id={cert.slug} className="text-2xl font-bold">
            {cert.title}
          </h2>
          <ExamList cert={cert} exams={exams.filter((exam) => !isPbqExam(exam.questions))} />
          <PbqExams cert={cert} exams={exams.filter((exam) => isPbqExam(exam.questions))} />
        </section>
      ))}
    </>
  );
}

type ListProps = { cert: Cert; exams: Exam[] };

function PbqExams({ cert, exams }: ListProps) {
  if (exams.length === 0) return null;
  return (
    <>
      <h3 className="mt-10 text-xl font-semibold">Performance-based questions (PBQs)</h3>
      <p className="mt-2 max-w-2xl text-muted">
        Hands-on tasks like the ones at the start of the real exam. You look through screens, run commands and choose
        settings, and you get points for each part that&apos;s right.
      </p>
      <ExamList cert={cert} exams={exams} />
    </>
  );
}

function ExamList({ cert, exams }: ListProps) {
  return (
    <ul className="mt-5 grid gap-5 sm:grid-cols-2">
      {exams.map((exam) => (
        <li key={exam.slug}>
          <Link
            href={`/mock-exams/${cert.slug}/${exam.slug}`}
            className="block h-full rounded-lg border border-line bg-surface p-6 hover:border-accent"
          >
            <p className="text-xl font-semibold">{exam.title}</p>
            <p className="mt-1 text-sm text-muted">Exam {cert.examCode}</p>
            <p className="mt-4 text-muted">
              {exam.questions.length} {isPbqExam(exam.questions) ? "tasks" : "questions"}, {exam.minutes} minutes. You need{" "}
              {exam.passingScore} out of 900.
            </p>
            <p className="mt-5 text-sm font-semibold text-accent">
              <BestScore examId={lessonIdOf(cert.slug, exam.slug)} passingScore={exam.passingScore} />
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
