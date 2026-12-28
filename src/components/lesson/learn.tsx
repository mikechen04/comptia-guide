"use client";

import type { LessonMeta } from "@/lib/content/schema";
import type { LearnMode } from "@/lib/progress/progress";
import { updateProgress } from "@/lib/progress/store";
import { useProgress } from "@/lib/progress/use-progress";

const modes: { id: LearnMode; label: string }[] = [
  { id: "watch", label: "Watch" },
  { id: "read", label: "Read" },
];

/** Shows the videos or the written lesson. The choice carries over to every lesson. */
export function Learn({ videos, children }: { videos: LessonMeta["videos"]; children: React.ReactNode }) {
  const mode = useProgress().learnMode?.mode ?? "read";

  function choose(next: LearnMode) {
    updateProgress((progress) => ({ ...progress, learnMode: { mode: next, at: new Date().toISOString() } }));
  }

  return (
    <section aria-labelledby="learn" className="mt-10">
      <h2 id="learn" className="text-2xl font-bold">
        Learn
      </h2>
      <div role="group" aria-label="How do you want to learn?" className="mt-5 inline-flex rounded-md border border-control p-1">
        {modes.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={mode === id}
            onClick={() => choose(id)}
            className={`min-h-10 rounded px-5 font-semibold ${
              mode === id ? "bg-accent text-on-accent" : "text-muted hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="mt-8">{mode === "watch" ? <Videos videos={videos} /> : <div className="prose">{children}</div>}</div>
    </section>
  );
}

function Videos({ videos }: { videos: LessonMeta["videos"] }) {
  return (
    <>
      <div className="space-y-10">
        {videos.map((video) => (
          <Video key={video.title} video={video} />
        ))}
      </div>
      <p className="mt-5 text-sm text-muted">
        {videos.length === 1 ? "Video" : "Videos"} by Professor Messer. Find his full free course at{" "}
        <a href="https://www.professormesser.com/" className="text-accent underline underline-offset-4">
          professormesser.com
        </a>
        .
      </p>
    </>
  );
}

function Video({ video }: { video: LessonMeta["videos"][number] }) {
  return (
    <figure>
      <figcaption className="mb-3 font-semibold">{video.title}</figcaption>
      {video.youtubeId === "TODO" ? (
        <p className="rounded-lg border border-line bg-surface p-6 text-muted">
          This video isn&apos;t linked yet. The Read tab covers the whole topic.
        </p>
      ) : (
        // youtube-nocookie.com is YouTube's own embed address that waits to set tracking cookies.
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}`}
          title={video.title}
          loading="lazy"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="aspect-video w-full rounded-lg border border-line bg-surface"
        />
      )}
    </figure>
  );
}
