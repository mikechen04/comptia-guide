import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { primaryButton, secondaryButton } from "@/components/button";
import { ReportMistake } from "@/components/feedback";
import { LabSteps } from "@/components/lab/lab-steps";
import { WriteUp } from "@/components/lab/write-up";
import { Section } from "@/components/lesson/section";
import { getCerts, getRoadmap, loadLabContent } from "@/lib/content/load";
import { renderMdx } from "@/lib/content/mdx";
import { labIdOf, lessonIdOf } from "@/lib/progress/progress";

type Props = { params: Promise<{ lab: string }> };

export const dynamicParams = false;

const allLabs = () => getRoadmap().flatMap((stage) => stage.labs.map((lab) => ({ lab, stage })));

export function generateStaticParams() {
  return allLabs().map(({ lab }) => ({ lab: lab.slug }));
}

async function findLab(params: Props["params"]) {
  const { lab: slug } = await params;
  const labs = allLabs();
  const index = labs.findIndex(({ lab }) => lab.slug === slug);
  const found = labs[index] ?? notFound();
  return { ...found, number: index + 1, next: labs[index + 1]?.lab };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lab } = await findLab(params);
  return { title: `${lab.title}, hands-on lab`, description: lab.summary };
}

const requirementLabels = [
  ["memory", "Memory (RAM)"],
  ["disk", "Free disk space"],
  ["software", "Software"],
  ["cost", "Cost"],
] as const;

export default async function LabPage({ params }: Props) {
  const { lab, stage, number, next } = await findLab(params);
  const { sections, writeUp } = loadLabContent(lab.slug);
  const lessons = getCerts().flatMap((cert) =>
    cert.lessons
      .filter((lesson) => lab.lessons.includes(lessonIdOf(cert.slug, lesson.slug)))
      .map((lesson) => ({ href: `/certs/${cert.slug}/${lesson.slug}`, title: lesson.title })),
  );
  const steps = await Promise.all(lab.steps.map(async ({ id, title, body }) => ({ id, title, body: await renderMdx(body) })));

  return (
    <article className="mx-auto max-w-3xl">
      <p className="text-muted">
        <Link href={`/roadmap#${stage.id}`} className="underline underline-offset-4 hover:text-ink">
          {stage.title}
        </Link>
        , lab {number}
      </p>
      <h1 className="mt-1 text-4xl font-bold tracking-tight text-balance">{lab.title}</h1>
      <p className="mt-3 text-lg text-muted">{lab.summary}</p>
      <p className="mt-2 text-muted">About {lab.minutes} minutes</p>
      {lab.status === "needs-review" && (
        <p className="mt-4 text-sm text-muted">
          <strong className="text-ink">Needs review.</strong> A person hasn&apos;t tried this lab yet, so a step may be
          wrong or out of date.
        </p>
      )}
      {lessons.length > 0 && (
        <p className="mt-4">
          Read first:{" "}
          {lessons.map((lesson, index) => (
            <span key={lesson.href}>
              {index > 0 && ", "}
              <Link href={lesson.href} className="text-accent underline underline-offset-4">
                {lesson.title}
              </Link>
            </span>
          ))}
        </p>
      )}

      <Section id="goal" title="Goal">
        <div className="prose mt-5">{await renderMdx(sections["Goal"])}</div>
      </Section>
      <Section id="need" title="What you need">
        <dl className="mt-5 grid gap-x-6 gap-y-4 rounded-lg border border-line bg-surface p-5 sm:grid-cols-2">
          {requirementLabels.map(([key, label]) => (
            <div key={key}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd>{lab.requirements[key]}</dd>
            </div>
          ))}
        </dl>
        <div className="prose mt-6">{await renderMdx(sections["What you need"])}</div>
      </Section>
      <Section id="steps" title="Steps">
        <LabSteps labId={labIdOf(lab.slug)} steps={steps} />
      </Section>
      <Section id="check" title="Check your work">
        <div className="prose mt-5">{await renderMdx(sections["Check your work"])}</div>
      </Section>
      <Section id="breaks" title="If it breaks">
        <div className="prose mt-5">{await renderMdx(sections["If it breaks"])}</div>
      </Section>
      <Section id="write-up" title="Write it up">
        <p className="mt-3 max-w-2xl text-muted">
          Copy this into a file on GitHub and fill it in with your own words and screenshots. Hide names, passwords, serial
          numbers and public IP addresses first.
        </p>
        <WriteUp template={writeUp} />
      </Section>

      <nav aria-label="Roadmap and next lab" className="mt-16 flex flex-col gap-3 border-t border-line pt-10 sm:flex-row sm:justify-between">
        <Link href="/roadmap" className={secondaryButton}>
          Back to the roadmap
        </Link>
        {next && (
          <Link href={`/roadmap/${next.slug}`} className={primaryButton}>
            Next lab: {next.title}
          </Link>
        )}
      </nav>
      <div className="mt-8">
        <ReportMistake on="lab" />
      </div>
    </article>
  );
}
