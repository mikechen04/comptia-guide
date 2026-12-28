/** An open book with a checkmark above it. Keep in step with src/app/icon.svg. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path fill="currentColor" d="M2 14.5 14.5 18v12L2 26.5zM30 14.5 17.5 18v12L30 26.5z" />
      <path
        className="stroke-accent"
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m9.5 7.5 5 5L23.5 3"
      />
    </svg>
  );
}
