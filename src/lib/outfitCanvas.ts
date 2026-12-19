/**
 * Чиста логика на конструктора: позиции, нормализирани спрямо канваса.
 *
 * Координатна система (същата като в outfit_items):
 *   x, y   — център на дрехата, 0..1 спрямо ширината / височината на канваса
 *   scale  — множител; кутията на дрехата е BASE_BOX × ширината на канваса × scale
 *   rotation — градуси, по часовниковата стрелка
 *   z      — ред на рисуване (по-голямо = отгоре), винаги 0..n-1 след normalize
 */
import type { Category } from './taxonomy';

export type Placement = {
  item_id: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  z: number;
};

/** Страна на квадратната кутия на дреха при scale = 1, като дял от ширината. */
export const BASE_BOX = 0.45;
export const MIN_SCALE = 0.25;
export const MAX_SCALE = 3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export const clampScale = (s: number) => clamp(s, MIN_SCALE, MAX_SCALE);
export const clampPos = (v: number) => clamp(v, 0, 1);

/** Ъгъл в (-180, 180]. */
export function normalizeRotation(deg: number): number {
  let r = deg % 360;
  if (r > 180) r -= 360;
  if (r <= -180) r += 360;
  return r === 0 ? 0 : r; // без -0
}

/** Сортира по z и ги преномерира 0..n-1 (запазва относителния ред). */
export function normalizeZ(ps: readonly Placement[]): Placement[] {
  return [...ps].sort((a, b) => a.z - b.z).map((p, i) => ({ ...p, z: i }));
}

/** Начална позиция според категорията — горнище горе, обувки долу и т.н. */
const DEFAULTS: Record<Category, { x: number; y: number; scale: number }> = {
  top: { x: 0.42, y: 0.3, scale: 1 },
  outerwear: { x: 0.58, y: 0.3, scale: 1.05 },
  dress: { x: 0.5, y: 0.42, scale: 1.3 },
  bottom: { x: 0.5, y: 0.64, scale: 1.1 },
  footwear: { x: 0.5, y: 0.88, scale: 0.55 },
  bag: { x: 0.8, y: 0.6, scale: 0.55 },
  accessory: { x: 0.2, y: 0.12, scale: 0.45 },
};

/** Добавя дреха най-отгоре; ако вече я има — нищо не променя. */
export function addPlacement(
  ps: readonly Placement[],
  itemId: string,
  category: Category,
): Placement[] {
  if (ps.some((p) => p.item_id === itemId)) return [...ps];
  const d = DEFAULTS[category];
  // Лек отстъп, ако на същото място вече има нещо — да не се скрие изцяло.
  const crowded = ps.filter((p) => Math.abs(p.x - d.x) < 0.05 && Math.abs(p.y - d.y) < 0.05);
  const shift = crowded.length * 0.06;
  const z = ps.reduce((m, p) => Math.max(m, p.z), -1) + 1;
  return [
    ...ps,
    {
      item_id: itemId,
      x: clampPos(d.x + shift),
      y: clampPos(d.y + shift),
      scale: d.scale,
      rotation: 0,
      z,
    },
  ];
}

export function removePlacement(ps: readonly Placement[], itemId: string): Placement[] {
  return normalizeZ(ps.filter((p) => p.item_id !== itemId));
}

export function updatePlacement(
  ps: readonly Placement[],
  itemId: string,
  patch: Partial<Omit<Placement, 'item_id' | 'z'>>,
): Placement[] {
  return ps.map((p) => {
    if (p.item_id !== itemId) return p;
    const next = { ...p, ...patch };
    return {
      ...next,
      x: clampPos(next.x),
      y: clampPos(next.y),
      scale: clampScale(next.scale),
      rotation: normalizeRotation(next.rotation),
    };
  });
}

/** Мести дрехата с една позиция напред (+1) или назад (-1) в z-order. */
export function moveZ(ps: readonly Placement[], itemId: string, dir: 1 | -1): Placement[] {
  const sorted = normalizeZ(ps);
  const i = sorted.findIndex((p) => p.item_id === itemId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= sorted.length) return sorted;
  const a = sorted[i]!;
  const b = sorted[j]!;
  sorted[i] = { ...b, z: a.z };
  sorted[j] = { ...a, z: b.z };
  return normalizeZ(sorted);
}

export const bringToFront = (ps: readonly Placement[], itemId: string): Placement[] =>
  normalizeZ(ps.map((p) => (p.item_id === itemId ? { ...p, z: Number.MAX_SAFE_INTEGER } : p)));

/** Пикселна кутия на дреха в канвас с ширина w (височината е w / aspect). */
export function boxFor(p: Placement, w: number, h: number) {
  const size = BASE_BOX * w * p.scale;
  return { cx: p.x * w, cy: p.y * h, size };
}

/** Локалната дата (не UTC!) като YYYY-MM-DD — за wear_logs.date. */
export function localISODate(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Име по подразбиране, ако не е въведено: „Аутфит 20.12“. */
export function defaultOutfitName(d: Date = new Date()): string {
  return `Аутфит ${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** Сравнява две подредби (за „има незапазени промени“). */
export function samePlacements(a: readonly Placement[], b: readonly Placement[]): boolean {
  if (a.length !== b.length) return false;
  const key = (p: Placement) =>
    [
      p.item_id,
      p.x.toFixed(4),
      p.y.toFixed(4),
      p.scale.toFixed(4),
      p.rotation.toFixed(2),
      p.z,
    ].join('|');
  const sa = normalizeZ(a).map(key);
  const sb = normalizeZ(b).map(key);
  return sa.every((k, i) => k === sb[i]);
}

/**
 * Коя дреха е под точката (пиксели в канваса)? Най-горната печели.
 * Точката се завърта обратно в локалните координати на кутията.
 */
export function hitTest(
  ps: readonly Placement[],
  px: number,
  py: number,
  w: number,
  h: number,
): string | null {
  const top = [...ps].sort((a, b) => b.z - a.z);
  for (const p of top) {
    const { cx, cy, size } = boxFor(p, w, h);
    const rad = (-p.rotation * Math.PI) / 180;
    const dx = px - cx;
    const dy = py - cy;
    const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
    const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
    const half = (size / 2) * 0.9; // малко по-тясно — прозрачните ръбове не хващат
    if (Math.abs(lx) <= half && Math.abs(ly) <= half) return p.item_id;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Жестове от сурови докосвания (еднакво в web и native)
// ---------------------------------------------------------------------------

/** Натрупани промени по време на жест: px отместване, множител, градуси. */
export type Live = { dx: number; dy: number; ds: number; dr: number };
export const NO_LIVE: Live = { dx: 0, dy: 0, ds: 1, dr: 0 };

export type TouchPoint = { x: number; y: number };

/** Изходна точка на жеста; подновява се при всяко добавяне/вдигане на пръст. */
export type TouchTracker = {
  count: number;
  fx: number;
  fy: number;
  dist: number;
  angle: number;
  base: Live;
};

const focal = (ts: readonly TouchPoint[]) => ({
  x: ts.reduce((s, t) => s + t.x, 0) / ts.length,
  y: ts.reduce((s, t) => s + t.y, 0) / ts.length,
});
const span = (a: TouchPoint, b: TouchPoint) => Math.hypot(b.x - a.x, b.y - a.y);
const angleDeg = (a: TouchPoint, b: TouchPoint) =>
  (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;

/** touches: до два пръста (останалите се игнорират). base: вече натрупаното. */
export function startTracking(touches: readonly TouchPoint[], base: Live): TouchTracker {
  const ts = touches.slice(0, 2);
  const f = focal(ts);
  const [a, b] = ts;
  const two = a && b;
  return {
    count: ts.length,
    fx: f.x,
    fy: f.y,
    dist: two ? Math.max(1, span(a, b)) : 0,
    angle: two ? angleDeg(a, b) : 0,
    base,
  };
}

export function trackMove(t: TouchTracker, touches: readonly TouchPoint[]): Live {
  const ts = touches.slice(0, 2);
  const f = focal(ts);
  const live: Live = {
    ...t.base,
    dx: t.base.dx + (f.x - t.fx),
    dy: t.base.dy + (f.y - t.fy),
  };
  const [a, b] = ts;
  if (t.count >= 2 && a && b) {
    live.ds = t.base.ds * (span(a, b) / t.dist);
    live.dr = t.base.dr + normalizeRotation(angleDeg(a, b) - t.angle);
  }
  return live;
}

/** Прилага натрупаното към дрехата (с ограниченията на updatePlacement). */
export function applyLive(ps: readonly Placement[], id: string, l: Live, w: number, h: number) {
  const p = ps.find((x) => x.item_id === id);
  if (!p || w <= 0 || h <= 0) return [...ps];
  return updatePlacement(ps, id, {
    x: p.x + l.dx / w,
    y: p.y + l.dy / h,
    scale: p.scale * l.ds,
    rotation: p.rotation + l.dr,
  });
}
