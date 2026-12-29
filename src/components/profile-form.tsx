"use client";

import { useRef, useState } from "react";
import { saveProfile } from "@/lib/account/account";
import { NAME_MAX, nameProblem, profileProblem, type Profile } from "@/lib/account/profile";
import { levelOf, xpOf } from "@/lib/level";
import { useProgress } from "@/lib/progress/use-progress";
import type { Crop } from "@/lib/crop";
import { openPicture, savePicture } from "@/lib/picture";
import { Avatar } from "./avatar";
import { primaryButton, secondaryButton } from "./button";
import { PictureEditor } from "./picture-editor";

/** Name, picture and leaderboard choice. `saved` is null until the user makes a profile. */
export function ProfileForm({ saved }: { saved: Profile | null }) {
  const [name, setName] = useState(saved?.displayName ?? "");
  const [avatar, setAvatar] = useState(saved?.avatar ?? null);
  /** A new picture that's being cropped. */
  const [editing, setEditing] = useState<HTMLCanvasElement | null>(null);
  const [show, setShow] = useState(saved?.showOnLeaderboard ?? false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const { frame } = levelOf(xpOf(useProgress()));

  async function pick(picked: File | undefined) {
    if (!picked) return;
    setMessage(null);
    try {
      setEditing(await openPicture(picked));
    } catch {
      setMessage({ text: "That picture couldn't be opened. Try a JPG or PNG.", bad: true });
    }
  }

  function apply(picture: HTMLCanvasElement, crop: Crop) {
    try {
      setAvatar(savePicture(picture, crop));
      setMessage({ text: "Save your profile to keep this picture.", bad: false });
    } catch {
      setMessage({ text: "That picture didn't work. Try a different one.", bad: true });
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const displayName = name.trim();
    const problem = nameProblem(displayName);
    if (problem) return setMessage({ text: problem, bad: true });
    setBusy(true);
    setMessage(null);
    try {
      await saveProfile({ displayName, avatar, showOnLeaderboard: show });
      setName(displayName);
      setMessage({ text: "Profile saved.", bad: false });
    } catch (error) {
      setMessage({ text: profileProblem(error), bad: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form onSubmit={save} noValidate className="mt-5 max-w-md">
        <div className="flex items-center gap-5">
          <Avatar name={name.trim()} picture={avatar} frame={frame} size="large" />
          <div className="flex flex-wrap gap-3">
            <input
              ref={file}
              type="file"
              accept="image/*"
              aria-label="Profile picture"
              className="hidden"
              onChange={(event) => {
                void pick(event.target.files?.[0]);
                event.target.value = ""; // So picking the same file again still counts.
              }}
            />
            <button type="button" onClick={() => file.current?.click()} className={secondaryButton}>
              {avatar ? "Change picture" : "Add a picture"}
            </button>
            {avatar && (
              <button type="button" onClick={() => setAvatar(null)} className={secondaryButton}>
                Remove
              </button>
            )}
          </div>
        </div>

        <label htmlFor="display-name" className="mt-6 block font-semibold">
          Display name
        </label>
        <input
          id="display-name"
          value={name}
          maxLength={NAME_MAX}
          autoComplete="nickname"
          onChange={(event) => setName(event.target.value)}
          className="mt-2 min-h-11 w-full rounded-md border border-control bg-surface px-3"
        />

        <label className="mt-5 flex cursor-pointer gap-3">
          <input
            type="checkbox"
            checked={show}
            aria-describedby="leaderboard-help"
            onChange={(event) => setShow(event.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-accent"
          />
          <span className="font-semibold">Show me on the leaderboard</span>
        </label>
        <p id="leaderboard-help" className="mt-1.5 pl-8 text-muted">
          Anyone who visits the site can then see your display name, picture, level and XP. Your email and quiz answers
          stay private. Untick this and save to leave.
        </p>

        <button type="submit" disabled={busy} className={`${primaryButton} mt-6`}>
          Save profile
        </button>
        <p role="status" className={message ? `mt-4 ${message.bad ? "text-wrong" : "text-accent"}` : ""}>
          {message?.text}
        </p>
      </form>
      {/* Outside the form, so Enter in the dialog doesn't save the profile. */}
      {editing && <PictureEditor picture={editing} onApply={apply} onClose={() => setEditing(null)} />}
    </>
  );
}
