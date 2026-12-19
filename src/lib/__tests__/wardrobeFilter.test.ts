import type { ItemWithStats } from '../items';
import { applyWardrobeFilter, costPerWear, EMPTY_FILTER } from '../wardrobeFilter';

function item(p: Partial<ItemWithStats>): ItemWithStats {
  return {
    id: p.id ?? 'x',
    user_id: 'u',
    image_path: null,
    original_image_path: null,
    name: '',
    category: 'top',
    subcategory: null,
    silhouette: null,
    length: null,
    rise: null,
    fit: null,
    pattern: null,
    colors: [],
    material: null,
    brand: null,
    size: null,
    formality: null,
    season: [],
    price: null,
    currency: 'BGN',
    purchase_date: null,
    source: 'photo',
    product_url: null,
    external_ref: null,
    notes: null,
    ai_tags: {},
    user_edited_fields: [],
    archived: false,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    wear_count: 0,
    last_worn: null,
    ...p,
  };
}

const items = [
  item({
    id: 'jeans',
    name: 'Светли дънки',
    category: 'bottom',
    subcategory: 'jeans',
    colors: ['light_blue'],
    silhouette: 'wide_leg',
    wear_count: 5,
    created_at: '2026-01-02T00:00:00Z',
  }),
  item({
    id: 'blazer',
    name: 'Черно сако',
    category: 'outerwear',
    brand: 'Zara',
    colors: ['black'],
    season: ['autumn'],
    wear_count: 1,
    created_at: '2026-01-03T00:00:00Z',
  }),
  item({
    id: 'tee',
    name: 'Бяла тениска',
    colors: ['white'],
    season: ['summer'],
    wear_count: 0,
    created_at: '2026-01-01T00:00:00Z',
  }),
];
const ids = (xs: ItemWithStats[]) => xs.map((x) => x.id);

describe('applyWardrobeFilter', () => {
  it('newest first by default', () => {
    expect(ids(applyWardrobeFilter(items, EMPTY_FILTER))).toEqual(['blazer', 'jeans', 'tee']);
  });
  it('filters by category and color', () => {
    expect(ids(applyWardrobeFilter(items, { ...EMPTY_FILTER, category: 'bottom' }))).toEqual([
      'jeans',
    ]);
    expect(
      ids(applyWardrobeFilter(items, { ...EMPTY_FILTER, colors: ['black', 'white'] })),
    ).toEqual(['blazer', 'tee']);
  });
  it('searches name, brand, Bulgarian labels', () => {
    expect(ids(applyWardrobeFilter(items, { ...EMPTY_FILTER, query: 'zara' }))).toEqual(['blazer']);
    expect(ids(applyWardrobeFilter(items, { ...EMPTY_FILTER, query: 'светлосиньо' }))).toEqual([
      'jeans',
    ]);
  });
  it('sorts by wear count', () => {
    expect(ids(applyWardrobeFilter(items, { ...EMPTY_FILTER, sort: 'most_worn' }))).toEqual([
      'jeans',
      'blazer',
      'tee',
    ]);
    expect(ids(applyWardrobeFilter(items, { ...EMPTY_FILTER, sort: 'least_worn' }))).toEqual([
      'tee',
      'blazer',
      'jeans',
    ]);
  });
});

describe('costPerWear', () => {
  it('divides price by wears; full price when never worn', () => {
    expect(costPerWear(100, 4)).toBe(25);
    expect(costPerWear(100, 0)).toBe(100);
    expect(costPerWear(null, 3)).toBeNull();
  });
});
