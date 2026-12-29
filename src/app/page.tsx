import Link from "next/link";
import { getCerts } from "@/lib/content/load";
import { site } from "@/lib/site";

// Tells Google what name to show for the site in results.
const siteData = JSON.stringify({ "@context": "https://schema.org", "@type": "WebSite", name: site.name, url: `${site.url}/` });

const steps = [
  { title: "Learn", text: "Watch the Professor Messer video or read a written lesson. Either one covers the topic." },
  { title: "Quiz", text: "Answer 5 to 8 questions. You need 80% to pass, and you can retry as often as you like." },
  { title: "Hands-on", text: "Finish one short task, like putting repair steps in order." },
];

export default function LandingPage() {
  const certs = getCerts();
  const first = certs[0];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: siteData }} />
      <section className="max-w-2xl">
        <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
          Study for CompTIA exams, one lesson at a time
        </h1>
        <p className="mt-5 text-lg text-muted">
          Pick a cert and work through its lessons in order, or skip to the ones you need. It&apos;s free, and you
          don&apos;t need an account.
        </p>
        {first && (
          <Link
            href={`/certs/${first.slug}`}
            className="mt-8 inline-flex min-h-12 items-center rounded-md bg-accent px-6 font-semibold text-on-accent hover:opacity-90"
          >
            Start {first.title.replace("CompTIA ", "")}
          </Link>
        )}
      </section>

      <section className="mt-20" aria-labelledby="certs">
        <h2 id="certs" className="text-2xl font-bold">
          Certs
        </h2>
        <ul className="mt-6 grid gap-5 sm:grid-cols-2">
          {certs.map((cert) => (
            <li key={cert.slug}>
              <Link
                href={`/certs/${cert.slug}`}
                className="block h-full rounded-lg border border-line bg-surface p-6 hover:border-accent"
              >
                <h3 className="text-xl font-semibold">{cert.title}</h3>
                <p className="mt-1 text-sm text-muted">Exam {cert.examCode}</p>
                <p className="mt-4 text-muted">{cert.summary}</p>
                <p className="mt-5 text-sm font-semibold text-accent">
                  {cert.lessons.length} {cert.lessons.length === 1 ? "lesson" : "lessons"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-20" aria-labelledby="how">
        <h2 id="how" className="text-2xl font-bold">
          How a lesson works
        </h2>
        <ol className="mt-6 grid gap-8 sm:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="border-t-2 border-accent pt-4">
              <h3 className="font-semibold">
                {index + 1}. {step.title}
              </h3>
              <p className="mt-2 text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
