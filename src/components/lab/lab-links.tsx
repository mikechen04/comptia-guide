import Link from "next/link";
import type { LabMeta } from "@/lib/content/schema";

/** Links from a lesson to the labs that practice it. Shows nothing if there are none. */
export function LabLinks({ labs }: { labs: LabMeta[] }) {
  if (labs.length === 0) return null;
  return (
    <section aria-labelledby="labs" className="mt-16 border-t border-line pt-10">
      <h2 id="labs" className="text-2xl font-bold">
        Go further with a lab
      </h2>
      <p className="mt-2 text-muted">Optional. Labs take longer, and you do them on a real computer.</p>
      <ul className="mt-5 space-y-3">
        {labs.map((lab) => (
          <li key={lab.slug}>
            <Link href={`/roadmap/${lab.slug}`} className="block rounded-lg border border-line bg-surface p-5 hover:border-accent">
              <span className="block font-semibold">{lab.title}</span>
              <span className="mt-1 block text-muted">{lab.summary}</span>
              <span className="mt-1 block text-sm text-muted">About {lab.minutes} minutes</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
