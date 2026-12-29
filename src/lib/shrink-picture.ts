const SIZE = 160;
/** The database refuses anything longer. */
const MAX_LENGTH = 30_000;

/**
 * Crops a picture to a small square JPEG. Drawing it again also drops hidden
 * details that phones save in photos, such as where one was taken.
 */
export async function shrinkPicture(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can't draw pictures");
  // JPEG has no see-through parts, so they'd turn black without this.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, SIZE, SIZE);
  context.imageSmoothingQuality = "high";
  const side = Math.min(image.width, image.height);
  context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  image.close();
  for (const quality of [0.85, 0.6, 0.3]) {
    const picture = canvas.toDataURL("image/jpeg", quality);
    if (picture.length <= MAX_LENGTH) return picture;
  }
  throw new Error("The picture is still too big");
}
