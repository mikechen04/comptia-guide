import type { Metadata } from "next";
import { LabRow, LessonRow } from "@/components/lesson-row";
import { StageProgress, type StageItem } from "@/components/stage-progress";
import { getRoadmap } from "@/lib/content/load";
import type { Stage } from "@/lib/content/schema";
import { labIdOf, lessonIdOf } from "@/lib/progress/progress";

export const metadata: Metadata = {
  title: "IT Career Roadmap",
  description: "Six stages from zero to ready for an entry-level IT job: the CompTIA A+, then labs for Active Directory, Microsoft 365 and ticketing.",
};

const lessonsOf = (stage: Stage) => stage.cert?.lessons.filter((lesson) => lesson.status !== "planned") ?? [];

/** What a stage asks you to finish, in order: its lessons, then its labs. */
const itemsOf = (stage: Stage): StageItem[] => [
  ...lessonsOf(stage).map((lesson) => ({
    id: lessonIdOf(stage.cert!.slug, lesson.slug),
    href: `/certs/${stage.cert!.slug}/${lesson.slug}`,
    title: lesson.title,
  })),
  ...stage.labs.map((lab) => ({
    id: labIdOf(lab.slug),
    href: `/roadmap/${lab.slug}`,
    title: lab.title,
    steps: lab.steps.map((step) => step.id),
  })),
];

export default function RoadmapPage() {
  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">Roadmap</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">
        From zero to ready for an entry-level IT job, in six stages. Go in order if you&apos;re new. Nothing is locked,
        so you can also start anywhere.
      </p>
      <ol className="mt-12 space-y-6">
        {getRoadmap().map((stage, index) => {
          const lessons = lessonsOf(stage);
          return (
            <li key={stage.id}>
              <section aria-labelledby={stage.id} className="rounded-lg border border-line bg-surface p-6">
                <p className="text-sm text-muted">Stage {index + 1}</p>
                <h2 id={stage.id} className="mt-1 text-2xl font-bold">
                  {stage.title}
                </h2>
                <p className="mt-2 max-w-2xl text-muted">{stage.summary}</p>
                <StageProgress title={stage.title} items={itemsOf(stage)} />
                {stage.cert && lessons.length > 0 && (
                  <details className="mt-6 border-t border-line pt-2">
                    <summary className="py-2.5 font-semibold hover:text-accent">Show all {lessons.length} lessons</summary>
                    <ol>
                      {lessons.map((lesson) => (
                        <LessonRow key={lesson.slug} certSlug={stage.cert!.slug} lesson={lesson} />
                      ))}
                    </ol>
                  </details>
                )}
                {stage.labs.length > 0 && (
                  <div className={`border-t border-line pt-4 ${stage.cert ? "mt-2" : "mt-6"}`}>
                    <ol aria-label={`${stage.title} labs`}>
                      {stage.labs.map(({ slug, title, summary, minutes, steps }) => (
                        <LabRow key={slug} lab={{ slug, title, summary, minutes, steps: steps.map(({ id }) => id) }} />
                      ))}
                    </ol>
                  </div>
                )}
              </section>
            </li>
          );
        })}
      </ol>
    </>
  );
}
