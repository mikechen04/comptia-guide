export type Size = { width: number; height: number };
/** The square part of a picture to keep. x and y are its top left corner, in the picture's own pixels. */
export type Crop = { x: number; y: number; zoom: number };

export const MAX_ZOOM = 4;

/** At zoom 1, the square is as big as the picture allows. */
export const sideOf = ({ width, height }: Size, zoom: number) => Math.min(width, height) / zoom;

const between = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

/** Keeps the square inside the picture, so there are never empty edges. */
function keepInside(size: Size, { x, y, zoom }: Crop): Crop {
  const side = sideOf(size, zoom);
  return { x: between(x, 0, size.width - side), y: between(y, 0, size.height - side), zoom };
}

/** The middle of the picture, zoomed all the way out. */
export function startCrop(size: Size): Crop {
  const side = sideOf(size, 1);
  return { x: (size.width - side) / 2, y: (size.height - side) / 2, zoom: 1 };
}

/** Slides the picture. The amounts are parts of the preview's width, so 0.5 is half of it. */
export function movePicture(size: Size, crop: Crop, right: number, down: number): Crop {
  const side = sideOf(size, crop.zoom);
  return keepInside(size, { ...crop, x: crop.x - right * side, y: crop.y - down * side });
}

/** Zooms while the spot at `at` stays still, such as under the mouse. 0 is the left or top edge, and 1 the right or bottom. */
export function zoomTo(size: Size, crop: Crop, zoom: number, at = { x: 0.5, y: 0.5 }): Crop {
  const next = between(zoom, 1, MAX_ZOOM);
  const shrunk = sideOf(size, crop.zoom) - sideOf(size, next);
  return keepInside(size, { x: crop.x + at.x * shrunk, y: crop.y + at.y * shrunk, zoom: next });
}
