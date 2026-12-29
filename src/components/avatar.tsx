type Props = { name?: string; picture?: string | null; frame?: string; size?: "small" | "large" };

const sizes = { small: "size-10 border-2", large: "size-20 border-4 text-3xl" };

/** A round profile picture. Without one, it shows the name's first letter, or a person for guests. */
export function Avatar({ name, picture, frame = "border-line", size = "small" }: Props) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-surface font-semibold text-accent ${sizes[size]} ${frame}`}
    >
      {picture ? (
        // The picture is already small and inside the page's data, so next/image has nothing to do.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={picture} alt="" className="size-full object-cover" />
      ) : name ? (
        [...name][0]!.toUpperCase()
      ) : (
        <svg viewBox="0 0 24 24" className="size-3/5" fill="currentColor">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0z" />
        </svg>
      )}
    </span>
  );
}
