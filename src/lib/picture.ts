import { sideOf, type Crop } from "./crop";

const SAVED_SIZE = 160;
/** The database refuses anything longer. */
const MAX_LENGTH = 30_000;
/** Big enough to stay sharp at full zoom, and small enough to drag smoothly on a phone. */
const MAX_SHORT_SIDE = 1024;

function newCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can't draw pictures");
  context.imageSmoothingQuality = "high";
  return { canvas, context };
}

/** Reads a picture file, ready for cropping. */
export async function openPicture(file: File): Promise<HTMLCanvasElement> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SHORT_SIDE / Math.min(image.width, image.height));
  const { canvas, context } = newCanvas(image.width * scale, image.height * scale);
  // JPEG has no see-through parts, so they'd turn black without this.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas;
}

/** A copy turned a quarter turn clockwise. */
export function turnPicture(picture: HTMLCanvasElement): HTMLCanvasElement {
  const { canvas, context } = newCanvas(picture.height, picture.width);
  context.translate(canvas.width, 0);
  context.rotate(Math.PI / 2);
  context.drawImage(picture, 0, 0);
  return canvas;
}

/** Draws the cropped square so it fills a square canvas. */
export function drawCrop(target: HTMLCanvasElement, picture: HTMLCanvasElement, crop: Crop) {
  const side = sideOf(picture, crop.zoom);
  target.getContext("2d")?.drawImage(picture, crop.x, crop.y, side, side, 0, 0, target.width, target.height);
}

/**
 * The cropped square as a small JPEG to save. Drawing it again also drops hidden
 * details that phones save in photos, such as where one was taken.
 */
export function savePicture(picture: HTMLCanvasElement, crop: Crop): string {
  const { canvas } = newCanvas(SAVED_SIZE, SAVED_SIZE);
  drawCrop(canvas, picture, crop);
  for (const quality of [0.85, 0.6, 0.3]) {
    const saved = canvas.toDataURL("image/jpeg", quality);
    if (saved.length <= MAX_LENGTH) return saved;
  }
  throw new Error("The picture is still too big");
}
