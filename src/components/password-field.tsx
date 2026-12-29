"use client";

import { useState } from "react";
import { field } from "./field";

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** True when the user is choosing a password, not typing one they already have. */
  isNew: boolean;
};

export function PasswordField({ label, value, onChange, isNew }: Props) {
  const [show, setShow] = useState(false);

  return (
    <>
      <label htmlFor="password" className="block font-semibold">
        {label}
      </label>
      <input
        id="password"
        type={show ? "text" : "password"}
        required
        minLength={isNew ? 8 : undefined}
        autoComplete={isNew ? "new-password" : "current-password"}
        autoCapitalize="off"
        spellCheck={false}
        aria-describedby={isNew ? "password-help" : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={field}
      />
      <label className="mt-3 flex w-fit items-center gap-2.5 text-muted">
        <input
          type="checkbox"
          checked={show}
          onChange={(event) => setShow(event.target.checked)}
          className="size-4 accent-accent"
        />
        Show password
      </label>
      {isNew && (
        <p id="password-help" className="mt-3 text-muted">
          Use at least 8 characters.
        </p>
      )}
    </>
  );
}
