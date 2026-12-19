/**
 * Махане на фон в браузъра с @imgly/background-removal (локално, безплатно).
 *
 * ЛИЦЕНЗ: AGPL-3.0 — ок за лична употреба; при публичен продукт смени
 * имплементацията (интерфейсът removeBackground остава същият).
 *
 * Защо от CDN, а не от bundle-а: Metro не може да бундълне onnxruntime-web
 * (динамичен import на променлива). Затова библиотеката се зарежда по време
 * на работа, с ТОЧНО фиксирана версия. Моделът и WASM файловете идват
 * така или иначе от CDN-а на IMG.LY (~80 MB при първо ползване, после кеш).
 * npm пакетът е само devDependency — заради типовете.
 */
import type * as Imgly from '@imgly/background-removal';

export type BgProgress = (stage: 'download' | 'compute', fraction: number) => void;

const IMGLY_VERSION = '1.7.0';
const IMGLY_URL = `https://cdn.jsdelivr.net/npm/@imgly/background-removal@${IMGLY_VERSION}/+esm`;

// Истински браузърен import(), невидим за Metro.
const nativeImport = new Function('url', 'return import(url)') as (
  url: string,
) => Promise<typeof Imgly>;

let libPromise: Promise<typeof Imgly> | null = null;
function loadLib(): Promise<typeof Imgly> {
  libPromise ??= nativeImport(IMGLY_URL).catch((err: unknown) => {
    libPromise = null; // позволи повторен опит
    throw err;
  });
  return libPromise;
}

export async function removeBackground(image: Blob, onProgress?: BgProgress): Promise<Blob> {
  const lib = await loadLib();
  return lib.removeBackground(image, {
    model: 'isnet_fp16',
    output: { format: 'image/png' },
    progress: (key: string, current: number, total: number) => {
      if (!onProgress || total <= 0) return;
      onProgress(key.startsWith('fetch') ? 'download' : 'compute', current / total);
    },
  });
}
