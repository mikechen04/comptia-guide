export function ProgressBar({ label, done, total, unit = "lessons" }: { label: string; done: number; total: number; unit?: string }) {
  const text = `${done} of ${total} ${unit} complete`;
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
