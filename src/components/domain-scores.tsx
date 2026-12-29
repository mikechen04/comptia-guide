"use client";

import Link from "next/link";
import { useProgress } from "@/lib/progress/use-progress";
import { domainScores, weakestDomain, type AnswerKey } from "@/lib/review";

type Props = { certSlug: string; certTitle: string; domains: { number: number; title: string }[]; keys: AnswerKey[] };

/** One cert's score in each exam domain, with the weakest one pointed out. */
export function DomainScores({ certSlug, certTitle, domains, keys }: Props) {
  const scores = domainScores(useProgress(), keys);
  const weakest = domains.find((domain) => domain.number === weakestDomain(scores));

  return (
    <div>
      <h3 className="font-semibold">{certTitle}</h3>
      {scores.size === 0 ? (
        <p className="mt-2 text-muted">No scores yet. Take a quiz to see them.</p>
      ) : (
        <>
          {weakest && (
            <p className="mt-2">
              Study next:{" "}
              <Link href={`/certs/${certSlug}#domain-${weakest.number}`} className="text-accent underline underline-offset-4">
                {weakest.title}
              </Link>
              , your lowest score.
            </p>
          )}
          <ul className="mt-4 space-y-5">
            {domains.map((domain) => {
              const { right, answered } = scores.get(domain.number) ?? { right: 0, answered: 0 };
              const percent = answered > 0 ? Math.floor((right / answered) * 100) : 0;
              return (
                <li key={domain.number}>
                  <p className="flex justify-between gap-4">
                    <span>
                      {domain.number}. {domain.title}
                    </span>
                    <span className="shrink-0 text-muted tabular-nums">
                      {answered > 0 ? `${percent}%, ${right} of ${answered}` : "No answers yet"}
                    </span>
                  </p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-line" aria-hidden="true">
                    <div className="h-full bg-accent" style={{ width: `${percent}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
