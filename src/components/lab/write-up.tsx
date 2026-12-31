"use client";

import { useState } from "react";
import { secondaryButton } from "@/components/button";

/** A template to paste into GitHub, with a button that copies it. */
export function WriteUp({ template }: { template: string }) {
  const [message, setMessage] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(template);
      setMessage("Copied.");
    } catch {
      setMessage("Your browser blocked the copy. Select the text and copy it yourself.");
    }
  }

  return (
    <>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button type="button" onClick={copy} className={secondaryButton}>
          Copy template
        </button>
        <p role="status" className="text-muted">
          {message}
        </p>
      </div>
      <pre
        tabIndex={0}
        role="region"
        aria-label="Write-up template"
        className="mt-4 overflow-x-auto rounded-lg border border-line bg-surface p-5 font-mono text-sm whitespace-pre-wrap"
      >
        {template}
      </pre>
    </>
  );
}
