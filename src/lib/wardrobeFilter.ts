/** Филтриране, търсене и сортиране на гардероба (в паметта; <500 дрехи). */
import type { ItemWithStats } from './items';
import {
  CATEGORY_LABELS,
  COLOR_INFO,
  SUBCATEGORY_LABELS,
  type Category,
  type ColorName,
  type Fit,
  type Season,
  type Silhouette,
} from './taxonomy';

export type SortKey = 'newest' | 'most_worn' | 'least_worn';

export type WardrobeFilter = {
  query: string;
  category: Category | null;
  colors: ColorName[];
  seasons: Season[];
  silhouettes: Silhouette[];
  fits: Fit[];
  sort: SortKey;
};

export const EMPTY_FILTER: WardrobeFilter = {
  query: '',
  category: null,
  colors: [],
  seasons: [],
  silhouettes: [],
  fits: [],
  sort: 'newest',
};

export function activeFilterCount(f: WardrobeFilter): number {
  return f.colors.length + f.seasons.length + f.silhouettes.length + f.fits.length;
}

function haystack(item: ItemWithStats): string {
  const parts = [
    item.name,
    item.brand,
    item.material,
    item.subcategory,
    item.subcategory ? SUBCATEGORY_LABELS[item.subcategory] : null,
    CATEGORY_LABELS[item.category as Category],
    ...item.colors.map((c) => COLOR_INFO[c as ColorName]?.label ?? c),
  ];
  return parts.filter(Boolean).join(' ').toLowerCase();
}

const intersects = (values: readonly string[], wanted: readonly string[]) =>
  wanted.length === 0 || values.some((v) => wanted.includes(v));
const matches = (value: string | null, wanted: readonly string[]) =>
  wanted.length === 0 || (value !== null && wanted.includes(value));

export function applyWardrobeFilter(items: ItemWithStats[], f: WardrobeFilter): ItemWithStats[] {
  const terms = f.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const out = items.filter(
    (it) =>
      (f.category === null || it.category === f.category) &&
      intersects(it.colors, f.colors) &&
      intersects(it.season, f.seasons) &&
      matches(it.silhouette, f.silhouettes) &&
      matches(it.fit, f.fits) &&
      (terms.length === 0 || terms.every((t) => haystack(it).includes(t))),
  );

  const byNewest = (a: ItemWithStats, b: ItemWithStats) => b.created_at.localeCompare(a.created_at);
  switch (f.sort) {
    case 'most_worn':
      return out.sort((a, b) => b.wear_count - a.wear_count || byNewest(a, b));
    case 'least_worn':
      // Най-малко носени първо; при равенство — носени отдавна / добавени отдавна.
      return out.sort(
        (a, b) =>
          a.wear_count - b.wear_count ||
          (a.last_worn ?? a.created_at).localeCompare(b.last_worn ?? b.created_at),
      );
    default:
      return out.sort(byNewest);
  }
}

/** Cost per wear; null ако няма цена. При 0 носения = цялата цена. */
export function costPerWear(price: number | null, wearCount: number): number | null {
  if (price === null) return null;
  return wearCount > 0 ? price / wearCount : price;
}
