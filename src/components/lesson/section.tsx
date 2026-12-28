/** One numbered part of a lesson, with a "done" tag beside its heading. */
export function Section({
  id,
  title,
  doneText,
  children,
}: {
  id: string;
  title: string;
  doneText?: string | false;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="mt-16 border-t border-line pt-10">
      <div className="flex flex-wrap items-baseline gap-x-4">
        <h2 id={id} tabIndex={-1} className="scroll-mt-6 text-2xl font-bold outline-none">
          {title}
        </h2>
        {doneText && <p className="font-semibold text-accent">{doneText}</p>}
      </div>
      {children}
    </section>
  );
}
