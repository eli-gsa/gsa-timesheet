// Browser-side picture helpers for the guide editor: load a picture, shrink it to a
// sensible size, and save it under the 2 MB limit.

export const MAX_BYTES = 2 * 1024 * 1024;
export const MAX_WIDTH = 1600; // pictures show at half page width, so this is already generous

export async function loadBitmap(blob: Blob): Promise<ImageBitmap> {
  return createImageBitmap(blob);
}

// The picture drawn onto a canvas, scaled down (never up) to MAX_WIDTH wide.
export function baseCanvas(bmp: ImageBitmap): HTMLCanvasElement {
  const scale = Math.min(1, MAX_WIDTH / bmp.width);
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * scale));
  c.height = Math.max(1, Math.round(bmp.height * scale));
  const ctx = c.getContext("2d")!;
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  return c;
}

const toBlob = (c: HTMLCanvasElement, type: string, q?: number) =>
  new Promise<Blob | null>((res) => c.toBlob((b) => res(b), type, q));

// PNG while it stays modest (crisp text), else JPEG at falling quality, then smaller
// and smaller until it fits under 2 MB.
export async function compressCanvas(src: HTMLCanvasElement): Promise<{ blob: Blob; mime: string } | null> {
  const png = await toBlob(src, "image/png");
  if (png && png.size <= 1_200_000) return { blob: png, mime: "image/png" };
  let c = src;
  for (let round = 0; round < 8; round++) {
    for (const q of [0.9, 0.8, 0.7, 0.6]) {
      const jpg = await toBlob(c, "image/jpeg", q);
      if (jpg && jpg.size <= MAX_BYTES) return { blob: jpg, mime: "image/jpeg" };
    }
    const next = document.createElement("canvas");
    next.width = Math.max(200, Math.round(c.width * 0.85));
    next.height = Math.max(120, Math.round(c.height * 0.85));
    next.getContext("2d")!.drawImage(c, 0, 0, next.width, next.height);
    c = next;
  }
  return null;
}
