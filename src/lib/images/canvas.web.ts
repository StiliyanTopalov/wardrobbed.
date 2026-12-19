/** Canvas помощници за обработка на снимки в браузъра. */

export type EncodeOptions = {
  maxSide: number;
  type: 'image/jpeg' | 'image/webp' | 'image/png';
  quality?: number;
  /** Запълва прозрачното (напр. '#FFFFFF' за JPEG към AI). */
  background?: string;
  /** Изрязва прозрачните полета около обекта (+ малко отстояние). */
  trimTransparent?: boolean;
};

type Rect = { x: number; y: number; w: number; h: number };

export async function loadBitmap(blob: Blob): Promise<ImageBitmap> {
  // EXIF ориентацията се прилага (телефонните снимки не излизат завъртени).
  return createImageBitmap(blob, { imageOrientation: 'from-image' });
}

export function canvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function ctx2d(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D не се поддържа.');
  return ctx;
}

/** Рамката около непрозрачните пиксели (alpha > 8), с 3% отстояние. */
function opaqueBounds(bitmap: ImageBitmap): Rect {
  const { width: w, height: h } = bitmap;
  const c = canvas(w, h);
  const ctx = ctx2d(c);
  ctx.drawImage(bitmap, 0, 0);
  const data = ctx.getImageData(0, 0, w, h).data;

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if ((data[(y * w + x) * 4 + 3] ?? 0) > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return { x: 0, y: 0, w, h }; // всичко е прозрачно

  const pad = Math.round(Math.max(maxX - minX, maxY - minY) * 0.03);
  const x = Math.max(0, minX - pad);
  const y = Math.max(0, minY - pad);
  return { x, y, w: Math.min(w, maxX + pad + 1) - x, h: Math.min(h, maxY + pad + 1) - y };
}

export function toBlob(c: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('Неуспешно кодиране.'))), type, quality),
  );
}

/**
 * Смаляване (макс. maxSide по дългата страна) + кодиране.
 * Забележка: Safari може да не кодира WebP → връща PNG; гледай blob.type.
 */
export async function encodeImage(source: Blob, opts: EncodeOptions): Promise<Blob> {
  const bitmap = await loadBitmap(source);
  try {
    const src = opts.trimTransparent
      ? opaqueBounds(bitmap)
      : { x: 0, y: 0, w: bitmap.width, h: bitmap.height };
    const scale = Math.min(1, opts.maxSide / Math.max(src.w, src.h));
    const out = canvas(
      Math.max(1, Math.round(src.w * scale)),
      Math.max(1, Math.round(src.h * scale)),
    );
    const ctx = ctx2d(out);
    ctx.imageSmoothingQuality = 'high';
    if (opts.background) {
      ctx.fillStyle = opts.background;
      ctx.fillRect(0, 0, out.width, out.height);
    }
    ctx.drawImage(bitmap, src.x, src.y, src.w, src.h, 0, 0, out.width, out.height);
    return await toBlob(out, opts.type, opts.quality ?? 0.85);
  } finally {
    bitmap.close();
  }
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result);
      resolve(result.slice(result.indexOf(',') + 1));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
