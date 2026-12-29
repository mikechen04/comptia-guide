"use client";

import { useId, useRef, useState } from "react";
import { dangerButton, secondaryButton } from "./button";

type Props = {
  /** The button's text, used in the dialog too. */
  action: string;
  question: string;
  /** What will be lost. */
  children: React.ReactNode;
  /** A word to type first, for the most serious actions. */
  typeToConfirm?: string;
  failed: string;
  onConfirm: () => Promise<void>;
};

/** A button that asks first, for things that can't be undone. */
export function ConfirmButton({ action, question, children, typeToConfirm, failed, onConfirm }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(false);
  const ready = !typeToConfirm || typed.trim().toLowerCase() === typeToConfirm;

  function open() {
    setTyped("");
    setProblem(false);
    dialog.current?.showModal();
  }

  async function confirm(event: React.FormEvent) {
    event.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setProblem(false);
    try {
      await onConfirm();
      dialog.current?.close();
    } catch {
      setProblem(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" onClick={open} className={`${secondaryButton} mt-5`}>
        {action}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`${id}-question`}
        aria-describedby={`${id}-details`}
        // Escape shouldn't hide the dialog while the work is still going.
        onCancel={(event) => busy && event.preventDefault()}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg border border-line bg-page p-6 text-ink backdrop:bg-black/60"
      >
        <form onSubmit={confirm}>
          <h2 id={`${id}-question`} className="text-2xl font-bold">
            {question}
          </h2>
          <div id={`${id}-details`} className="mt-3 text-muted">
            {children}
          </div>
          {typeToConfirm && (
            <label className="mt-5 block font-semibold">
              Type {typeToConfirm} to confirm
              <input
                value={typed}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                onChange={(event) => setTyped(event.target.value)}
                className="mt-2 min-h-11 w-full rounded-md border border-control bg-surface px-3 font-normal"
              />
            </label>
          )}
          <p role="alert" className={problem ? "mt-4 text-wrong" : ""}>
            {problem && failed}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {/* First, so it has the focus when the dialog opens. */}
            <button type="button" disabled={busy} onClick={() => dialog.current?.close()} className={secondaryButton}>
              Cancel
            </button>
            <button type="submit" disabled={!ready || busy} className={dangerButton}>
              {action}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
