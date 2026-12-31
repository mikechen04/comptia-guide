"use client";

import { toggleStep } from "@/lib/progress/progress";
import { updateProgress } from "@/lib/progress/store";
import { useProgress } from "@/lib/progress/use-progress";

type Step = { id: string; title: string; body: React.ReactNode };

/** The steps of a lab, each with a box to tick. The lab is complete when every box is ticked. */
export function LabSteps({ labId, steps }: { labId: string; steps: Step[] }) {
  const checked = useProgress().lessons[labId]?.checked ?? [];
  const done = steps.filter((step) => checked.includes(step.id)).length;

  return (
    <>
      <p role="status" className={`mt-2 ${done === steps.length ? "font-semibold text-accent" : "text-muted"}`}>
        {done === steps.length ? "Lab complete. Every step is done." : `${done} of ${steps.length} steps done. Tick each one as you finish it.`}
      </p>
      <ol className="mt-6 space-y-4">
        {steps.map((step, index) => (
          <li key={step.id} className="rounded-lg border border-line p-5">
            {/* Only the title is the label, so links and commands below don't tick the box. */}
            <label className="flex cursor-pointer gap-3">
              <input
                type="checkbox"
                checked={checked.includes(step.id)}
                onChange={() => updateProgress((progress) => toggleStep(progress, labId, step.id))}
                className="mt-1 size-5 shrink-0 accent-accent"
              />
              <span className="text-lg font-semibold">
                {index + 1}. {step.title}
              </span>
            </label>
            <div className="prose mt-3 sm:pl-8">{step.body}</div>
          </li>
        ))}
      </ol>
    </>
  );
}
