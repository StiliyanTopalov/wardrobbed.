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

/**
 * iOS Safari има строг лимит на паметта за таб — там ползваме квантизирания
 * модел (~40 MB вместо ~80 MB). Качеството е малко по-ниско, но не се срива.
 */
function isIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export async function removeBackground(image: Blob, onProgress?: BgProgress): Promise<Blob> {
  const lib = await loadLib().catch((e: unknown) => {
    throw new Error(`зареждане на библиотеката: ${e instanceof Error ? e.message : String(e)}`);
  });
  return lib.removeBackground(image, {
    model: isIOS() ? 'isnet_quint8' : 'isnet_fp16',
    output: { format: 'image/png' },
    progress: (key: string, current: number, total: number) => {
      if (!onProgress || total <= 0) return;
      onProgress(key.startsWith('fetch') ? 'download' : 'compute', current / total);
    },
  });
}
