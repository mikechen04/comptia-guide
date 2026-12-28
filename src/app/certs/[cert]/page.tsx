import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonRow } from "@/components/lesson-row";
import { ProgressBar } from "@/components/progress-bar";
import { getCerts } from "@/lib/content/load";

type Props = { params: Promise<{ cert: string }> };

// Only certs that have a content folder get a page. Any other URL is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return getCerts().map((cert) => ({ cert: cert.slug }));
}

async function findCert(params: Props["params"]) {
  const { cert: slug } = await params;
  return getCerts().find((cert) => cert.slug === slug) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cert = await findCert(params);
  return { title: `${cert.title} (${cert.examCode})`, description: cert.summary };
}

export default async function CertPage({ params }: Props) {
  const cert = await findCert(params);

  return (
    <>
      <p className="text-muted">Exam {cert.examCode}</p>
      <h1 className="mt-1 text-4xl font-bold tracking-tight">{cert.title}</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">{cert.summary}</p>
      <div className="mt-8">
        {/* Real progress is connected in Phase 3. */}
        <ProgressBar done={0} total={cert.lessons.length} />
      </div>

      <div className="mt-12 space-y-4">
        {cert.domains.map((domain) => (
          <details
            key={domain.number}
            open={domain.lessons.length > 0}
            className="group rounded-lg border border-line bg-surface"
          >
            <summary className="flex list-none items-center gap-4 rounded-lg p-5">
              <svg
                viewBox="0 0 24 24"
                className="size-5 shrink-0 text-muted group-open:rotate-90"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m9 6 6 6-6 6" />
              </svg>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-semibold">
                  {domain.number}. {domain.title}
                </h2>
                <p className="text-sm text-muted">{domain.weight}% of the exam</p>
              </div>
              {domain.lessons.length > 0 && (
                <span className="shrink-0 text-sm text-muted tabular-nums">0 / {domain.lessons.length}</span>
              )}
            </summary>
            {domain.lessons.length > 0 ? (
              <ol className="px-5 pb-3">
                {domain.lessons.map((lesson) => (
                  <LessonRow key={lesson.slug} certSlug={cert.slug} lesson={lesson} done={false} />
                ))}
              </ol>
            ) : (
              <p className="px-5 pb-5 pl-14 text-muted">No lessons here yet.</p>
            )}
          </details>
        ))}
      </div>
    </>
  );
}
