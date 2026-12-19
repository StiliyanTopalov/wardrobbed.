/**
 * Native: cover снимката още не се генерира (ще е с react-native-view-shot
 * при Android build-а). Списъкът показва колаж от позициите вместо нея.
 */
import type { Placement } from '../outfitCanvas';

export async function renderCover(
  _placements: readonly Placement[],
  _imageUrls: ReadonlyMap<string, string>,
): Promise<Blob | null> {
  return null;
}
