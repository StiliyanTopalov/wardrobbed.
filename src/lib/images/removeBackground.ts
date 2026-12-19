/**
 * Native имплементация — все още липсва (Android е втора цел).
 * По-късно: remove.bg API през Edge Function или on-device модел.
 */
export type BgProgress = (stage: 'download' | 'compute', fraction: number) => void;

export async function removeBackground(_image: Blob, _onProgress?: BgProgress): Promise<Blob> {
  throw new Error('Махането на фон засега работи само в браузъра.');
}
