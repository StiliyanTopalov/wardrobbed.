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
  /** Ако махането на фон не успя: причината (снимката е запазена с фона). */
  bgError?: string;
};

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Изпълнява стъпка и добавя името ѝ към грешката — за да е ясно къде е гръмнало. */
async function step<T>(label: string, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    throw new Error(`${label}: ${msg(e)}`);
  }
}

export const ORIGINAL_MAX_SIDE = 1280;
const AI_MAX_SIDE = 768;

export async function processClothingPhoto(
  file: Blob,
  onProgress?: BgProgress,
): Promise<ProcessedImage> {
  const original = await step('Четене на снимката', () =>
    encodeImage(file, { maxSide: ORIGINAL_MAX_SIDE, type: 'image/jpeg', quality: 0.85 }),
  );

  // Махането на фон е „хубаво да има“: ако се провали (напр. iOS Safari
  // прекъсне свалянето на модела), продължаваме със снимката с фона.
  let cutout: Blob;
  let bgError: string | undefined;
  try {
    const transparent = await removeBackground(original, onProgress);
    cutout = await encodeImage(transparent, {
      maxSide: ORIGINAL_MAX_SIDE,
      type: 'image/webp',
      quality: 0.85,
      trimTransparent: true,
    });
  } catch (e) {
    console.error('removeBackground failed', e);
    bgError = msg(e);
    cutout = original;
  }

  const aiImage = await step('Подготовка за AI', () =>
    encodeImage(cutout, {
      maxSide: AI_MAX_SIDE,
      type: 'image/jpeg',
      quality: 0.85,
      background: '#FFFFFF',
    }),
  );
  return {
    original,
    cutout,
    aiImageBase64: await blobToBase64(aiImage),
    aiMediaType: 'image/jpeg',
    bgError,
  };
}

export function extensionFor(blob: Blob): 'jpg' | 'webp' | 'png' {
  if (blob.type === 'image/webp') return 'webp';
  if (blob.type === 'image/png') return 'png';
  return 'jpg';
}
