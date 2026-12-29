import { describe, expect, it } from "vitest";
import { MAX_ZOOM, movePicture, sideOf, startCrop, zoomTo } from "@/lib/crop";

const wide = { width: 600, height: 400 };

describe("cropping a picture", () => {
  it("starts in the middle, as big as it fits", () => {
    expect(startCrop(wide)).toEqual({ x: 100, y: 0, zoom: 1 });
    expect(sideOf(wide, 1)).toBe(400);
  });

  it("follows a drag, and stops at the picture's edges", () => {
    const start = startCrop(wide);
    expect(movePicture(wide, start, 0.1, 0)).toEqual({ x: 60, y: 0, zoom: 1 });
    expect(movePicture(wide, start, 5, 5)).toEqual({ x: 0, y: 0, zoom: 1 });
    expect(movePicture(wide, start, -5, -5)).toEqual({ x: 200, y: 0, zoom: 1 });
  });

  it("zooms around the middle, or around the mouse", () => {
    expect(zoomTo(wide, startCrop(wide), 2)).toEqual({ x: 200, y: 100, zoom: 2 });
    expect(zoomTo(wide, startCrop(wide), 2, { x: 0, y: 0 })).toEqual({ x: 100, y: 0, zoom: 2 });
  });

  it("limits the zoom", () => {
    expect(zoomTo(wide, startCrop(wide), 99).zoom).toBe(MAX_ZOOM);
    expect(zoomTo(wide, startCrop(wide), 0.1)).toEqual(startCrop(wide));
  });

  it("has no empty edges after zooming out from a corner", () => {
    const corner = movePicture(wide, zoomTo(wide, startCrop(wide), 4), -9, -9);
    expect(corner).toEqual({ x: 500, y: 300, zoom: 4 });
    expect(zoomTo(wide, corner, 1)).toEqual({ x: 200, y: 0, zoom: 1 });
  });
});
