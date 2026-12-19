/**
 * Cover снимка на аутфит: рисува дрехите върху canvas по същите правила
 * като OutfitCanvas (център, квадратна кутия, contain, ротация, z-order).
 */
import { boxFor, normalizeZ, type Placement } from '../outfitCanvas';
import { colors, layout } from '../../theme';
import { canvas, ctx2d, loadBitmap, toBlob } from './canvas.web';

const COVER_WIDTH = 900;

/** imageUrls: item_id → URL на изрязаната снимка (signed URL). */
export async function renderCover(
  placements: readonly Placement[],
  imageUrls: ReadonlyMap<string, string>,
): Promise<Blob | null> {
  const w = COVER_WIDTH;
  const h = Math.round(w / layout.canvasAspect);
  const out = canvas(w, h);
  const ctx = ctx2d(out);
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = colors.itemCard;
  ctx.fillRect(0, 0, w, h);

  const ordered = normalizeZ(placements);
  // Зареждаме паралелно, рисуваме по реда на z.
  const bitmaps = await Promise.all(
    ordered.map(async (p) => {
      const url = imageUrls.get(p.item_id);
      if (!url) return null;
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        return await loadBitmap(await res.blob());
      } catch {
        return null;
      }
    }),
  );

  ordered.forEach((p, i) => {
    const bmp = bitmaps[i];
    if (!bmp) return;
    const { cx, cy, size } = boxFor(p, w, h);
    const k = Math.min(size / bmp.width, size / bmp.height);
    const dw = bmp.width * k;
    const dh = bmp.height * k;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((p.rotation * Math.PI) / 180);
    ctx.drawImage(bmp, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
    bmp.close();
  });

  const webp = await toBlob(out, 'image/webp', 0.85);
  // Safari може да върне PNG вместо WebP — и двете са разрешени в bucket-а.
  return webp;
}
