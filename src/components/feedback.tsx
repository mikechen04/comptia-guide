"use client";

import { useId, useRef, useState } from "react";
import { sendFeedback, signInAvailable } from "@/lib/account/account";
import { feedbackProblem, MESSAGE_MAX, MESSAGE_MIN, type Feedback } from "@/lib/account/feedback";
import { primaryButton, secondaryButton } from "./button";

/**
 * A "Report a mistake" link that opens a small form in place. Give it a question id when it's about one question,
 * and a page when the question belongs to a different page than this one.
 */
export function ReportMistake({ questionId, page, on = "lesson" }: { questionId?: string; page?: string; on?: "lesson" | "lab" }) {
  const [state, setState] = useState<"closed" | "open" | "sent">("closed");
  const opener = useRef<HTMLButtonElement>(null);
  if (!signInAvailable) return null;

  if (state === "sent") {
    return (
      <p role="status" className="py-2.5 text-sm text-muted">
        Thanks. Your report was sent.
      </p>
    );
  }
  return (
    <div>
      <button
        ref={opener}
        type="button"
        aria-expanded={state === "open"}
        onClick={() => setState(state === "open" ? "closed" : "open")}
        className="py-2.5 text-sm text-muted underline underline-offset-4 hover:text-ink"
      >
        {questionId ? "Report a mistake in this question" : `Report a mistake in this ${on}`}
      </button>
      {state === "open" && (
        <MessageBox
          kind="mistake"
          questionId={questionId}
          page={page}
          label="What's wrong?"
          autoFocus
          onSent={() => setState("sent")}
          onCancel={() => {
            setState("closed");
            opener.current?.focus();
          }}
        />
      )}
    </div>
  );
}

export function SuggestionBox() {
  const [sent, setSent] = useState(false);
  if (!signInAvailable) return <p className="mt-10 text-muted">Suggestions aren&apos;t set up on this site yet.</p>;
  if (!sent) return <MessageBox kind="suggestion" label="Your suggestion" onSent={() => setSent(true)} />;
  return (
    <div role="status" className="mt-10">
      <p className="text-xl font-bold text-accent">Thanks. Your suggestion was sent.</p>
      <button type="button" onClick={() => setSent(false)} className={`${secondaryButton} mt-5`}>
        Send another
      </button>
    </div>
  );
}

type Props = Pick<Feedback, "kind" | "questionId"> & {
  page?: string;
  label: string;
  autoFocus?: boolean;
  onSent: () => void;
  onCancel?: () => void;
};

// Not a <form>, because reports open inside the quiz's form, and forms can't be nested.
function MessageBox({ kind, questionId, page, label, autoFocus, onSent, onCancel }: Props) {
  const id = useId();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function send() {
    const text = message.trim();
    if (text.length < MESSAGE_MIN) return setProblem("Write a few words first.");
    setBusy(true);
    setProblem("");
    try {
      await sendFeedback({ kind, message: text, page: page ?? window.location.pathname, questionId });
      onSent();
    } catch (error) {
      setProblem(feedbackProblem(error));
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 max-w-xl">
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      <textarea
        id={id}
        rows={4}
        value={message}
        maxLength={MESSAGE_MAX}
        autoFocus={autoFocus}
        aria-describedby={`${id}-help`}
        onChange={(event) => setMessage(event.target.value)}
        className="mt-2 w-full rounded-md border border-control bg-surface px-3 py-2"
      />
      <p id={`${id}-help`} className="mt-1 text-sm text-muted">
        Don&apos;t include personal details. Messages are read, but you won&apos;t get a reply.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy} onClick={send} className={primaryButton}>
          {busy ? "Sending…" : "Send"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className={secondaryButton}>
            Cancel
          </button>
        )}
        <p role="alert" className="text-wrong">
          {problem}
        </p>
      </div>
    </div>
  );
}
