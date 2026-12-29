"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_ZOOM, movePicture, startCrop, zoomTo, type Crop } from "@/lib/crop";
import { drawCrop, turnPicture } from "@/lib/picture";
import { primaryButton, secondaryButton } from "./button";

/** How far one arrow key press moves the picture, as a part of the preview's width. */
const STEP = 0.04;
const arrows: Record<string, [number, number]> = {
  ArrowLeft: [-STEP, 0],
  ArrowRight: [STEP, 0],
  ArrowUp: [0, -STEP],
  ArrowDown: [0, STEP],
};

type Point = { x: number; y: number };
type Props = {
  picture: HTMLCanvasElement;
  onApply: (picture: HTMLCanvasElement, crop: Crop) => void;
  /** Runs however the dialog closes, after onApply if they applied it. */
  onClose: () => void;
};

/** A dialog to move, zoom and turn a new profile picture before using it. */
export function PictureEditor({ picture: original, onApply, onClose }: Props) {
  const [{ picture, crop }, setEdit] = useState({ picture: original, crop: startCrop(original) });
  const dialog = useRef<HTMLDialogElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  /** Fingers or mouse buttons that are down, and where. Two fingers pinch. */
  const held = useRef(new Map<number, Point>());

  const change = (next: (picture: HTMLCanvasElement, crop: Crop) => Crop) =>
    setEdit((edit) => ({ ...edit, crop: next(edit.picture, edit.crop) }));

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  useEffect(() => {
    if (preview.current) drawCrop(preview.current, picture, crop);
  }, [picture, crop]);

  useEffect(() => {
    const canvas = preview.current;
    // React's onWheel can't stop the page from scrolling, so listen directly.
    function onWheel(event: WheelEvent) {
      event.preventDefault();
      const at = spot(event);
      // Firefox can report lines instead of pixels.
      const amount = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * 30 : event.deltaY;
      change((size, now) => zoomTo(size, now, now.zoom * Math.exp(-amount / 500), at));
    }
    canvas?.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas?.removeEventListener("wheel", onWheel);
  }, []);

  /** Where a pointer is on the preview, from 0 to 1 each way. */
  function spot(event: { clientX: number; clientY: number }): Point {
    const box = preview.current!.getBoundingClientRect();
    return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
  }

  function drag(event: React.PointerEvent) {
    const points = held.current;
    if (!points.has(event.pointerId)) return;
    const before = grip([...points.values()]);
    points.set(event.pointerId, spot(event));
    const after = grip([...points.values()]);
    change((size, now) => {
      const moved = movePicture(size, now, after.x - before.x, after.y - before.y);
      return before.spread > 0 ? zoomTo(size, moved, moved.zoom * (after.spread / before.spread), after) : moved;
    });
  }

  function onKeyDown(event: React.KeyboardEvent) {
    const arrow = arrows[event.key];
    if (!arrow) return;
    event.preventDefault();
    change((size, now) => movePicture(size, now, ...arrow));
  }

  const letGo = (event: React.PointerEvent) => void held.current.delete(event.pointerId);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="picture-editor"
      onClose={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg border border-line bg-page p-6 text-ink backdrop:bg-black/60"
    >
      <h2 id="picture-editor" className="text-2xl font-bold">
        Edit picture
      </h2>
      <p id="picture-help" className="mt-2 text-muted">
        Drag to move it, or use the arrow keys.
      </p>
      <div className="relative mx-auto mt-5 aspect-square w-full max-w-64 overflow-hidden rounded-md">
        <canvas
          ref={preview}
          width={512}
          height={512}
          tabIndex={0}
          role="application"
          aria-label="Picture position"
          aria-describedby="picture-help"
          onKeyDown={onKeyDown}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            held.current.set(event.pointerId, spot(event));
          }}
          onPointerMove={drag}
          onPointerUp={letGo}
          onPointerCancel={letGo}
          className="peer size-full cursor-grab touch-none outline-none active:cursor-grabbing"
        />
        {/* Dims what the round frame will cut off. The ring also shows keyboard focus. */}
        <div className="pointer-events-none absolute inset-0 rounded-full border-2 border-white shadow-[0_0_0_200px_rgb(0_0_0/0.55)] peer-focus-visible:border-4 peer-focus-visible:border-accent" />
      </div>

      <label className="mt-5 flex items-center gap-4 font-semibold">
        Zoom
        <input
          type="range"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={crop.zoom}
          aria-valuetext={`${Math.round(crop.zoom * 100)}%`}
          onChange={(event) => {
            const zoom = Number(event.target.value);
            change((size, now) => zoomTo(size, now, zoom));
          }}
          className="h-11 min-w-0 flex-1 accent-accent"
        />
      </label>

      <div className="mt-2 flex gap-3">
        <button
          type="button"
          onClick={() =>
            setEdit((edit) => {
              const turned = turnPicture(edit.picture);
              return { picture: turned, crop: startCrop(turned) };
            })
          }
          className={`${secondaryButton} flex-1`}
        >
          Rotate
        </button>
        <button
          type="button"
          onClick={() => setEdit({ picture: original, crop: startCrop(original) })}
          className={`${secondaryButton} flex-1`}
        >
          Reset
        </button>
      </div>
      <div className="mt-6 flex gap-3 border-t border-line pt-6">
        <button type="button" onClick={() => dialog.current?.close()} className={`${secondaryButton} flex-1`}>
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onApply(picture, crop);
            dialog.current?.close();
          }}
          className={`${primaryButton} flex-1`}
        >
          Apply
        </button>
      </div>
    </dialog>
  );
}

/** The middle of the points held down, and how far apart the first two are. */
function grip(points: Point[]) {
  const [a, b] = points;
  if (!a) return { x: 0, y: 0, spread: 0 };
  if (!b) return { ...a, spread: 0 };
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, spread: Math.hypot(a.x - b.x, a.y - b.y) };
}
