export function ProgressBar({ label, done, total }: { label: string; done: number; total: number }) {
  const text = `${done} of ${total} lessons complete`;
  return (
    <div>
      <p className="text-sm text-muted tabular-nums">{text}</p>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-valuetext={text}
        className="mt-2 h-2 overflow-hidden rounded-full bg-line"
      >
        <div className="h-full bg-accent" style={{ width: total ? `${(done / total) * 100}%` : 0 }} />
      </div>
    </div>
  );
}
