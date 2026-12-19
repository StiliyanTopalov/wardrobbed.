/**
 * Пълната обработка на снимка на дреха преди качване:
 *   оригинал (макс. 1280px, JPEG 0.85) → махнат фон → изрязан до обекта (WebP/PNG)
 *   → малка версия върху бял фон за AI (768px JPEG).
 * Засега само за web (canvas + imgly).
 */
import { blobToBase64, encodeImage } from './canvas.web';
import { removeBackground, type BgProgress } from './removeBackground';

export type ProcessedImage = {
  original: Blob;
  cutout: Blob;
  /** base64 на JPEG версията за tag-item. */
  aiImageBase64: string;
  aiMediaType: 'image/jpeg';
};

export const ORIGINAL_MAX_SIDE = 1280;
const AI_MAX_SIDE = 768;

export async function processClothingPhoto(
  file: Blob,
  onProgress?: BgProgress,
): Promise<ProcessedImage> {
  const original = await encodeImage(file, {
    maxSide: ORIGINAL_MAX_SIDE,
    type: 'image/jpeg',
    quality: 0.85,
  });
  const transparent = await removeBackground(original, onProgress);
  const cutout = await encodeImage(transparent, {
    maxSide: ORIGINAL_MAX_SIDE,
    type: 'image/webp',
    quality: 0.85,
    trimTransparent: true,
  });
  const aiImage = await encodeImage(cutout, {
    maxSide: AI_MAX_SIDE,
    type: 'image/jpeg',
    quality: 0.85,
    background: '#FFFFFF',
  });
  return {
    original,
    cutout,
    aiImageBase64: await blobToBase64(aiImage),
    aiMediaType: 'image/jpeg',
  };
}

export function extensionFor(blob: Blob): 'jpg' | 'webp' | 'png' {
  if (blob.type === 'image/webp') return 'webp';
  if (blob.type === 'image/png') return 'png';
  return 'jpg';
}
