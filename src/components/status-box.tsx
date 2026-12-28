/** A small checkbox-style marker. It shows status and can't be clicked. */
export function StatusBox({ done, label }: { done: boolean; label: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      className={`relative grid size-5 shrink-0 place-items-center rounded border-2 ${
        done ? "border-accent bg-accent text-on-accent" : "border-control bg-surface"
      }`}
    >
      {done && (
        <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m3 8.5 3.5 3.5L13 4.5" />
        </svg>
      )}
    </span>
  );
}
