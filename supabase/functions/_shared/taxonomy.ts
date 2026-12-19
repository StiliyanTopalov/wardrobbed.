/**
 * Стойности на таксономията — ЕДИНСТВЕНИЯТ източник, споделен между
 * приложението (src/lib/taxonomy.ts го реекспортира) и Edge Functions.
 * Трябва да съвпада с check constraints в supabase/migrations/*_init.sql.
 * Този файл няма импорти, за да работи и в Node/Metro, и в Deno.
 */

export const CATEGORIES = [
  'top',
  'bottom',
  'outerwear',
  'dress',
  'footwear',
  'bag',
  'accessory',
] as const;
export type Category = (typeof CATEGORIES)[number];

/** Примерни подкатегории; в базата subcategory е свободен text (разширяемо). */
export const SUBCATEGORIES: Record<Category, readonly string[]> = {
  top: ['tshirt', 'shirt', 'polo', 'sweater', 'hoodie', 'sweatshirt', 'tank', 'blouse'],
  bottom: ['jeans', 'trousers', 'chinos', 'shorts', 'skirt', 'joggers', 'cargo'],
  outerwear: [
    'jacket',
    'blazer',
    'coat',
    'puffer',
    'bomber',
    'leather_jacket',
    'overshirt',
    'vest',
  ],
  dress: [],
  footwear: ['sneakers', 'boots', 'loafers', 'derby', 'sandals', 'heels'],
  bag: [],
  accessory: ['cap', 'beanie', 'belt', 'scarf', 'sunglasses', 'watch', 'jewelry'],
};

export const SILHOUETTES_BOTTOM = [
  'skinny',
  'slim',
  'straight',
  'tapered',
  'wide_leg',
  'baggy',
  'balloon',
  'barrel',
  'flare',
  'bootcut',
  'carrot',
] as const;
export const SILHOUETTES_TOP = [
  'fitted',
  'regular',
  'boxy',
  'dropped_shoulder',
  'cropped_boxy',
  'longline',
] as const;
export const SILHOUETTES_DRESS = ['a_line', 'bodycon', 'slip', 'pleated', 'wrap'] as const;
export const SILHOUETTES = [
  ...SILHOUETTES_BOTTOM,
  ...SILHOUETTES_TOP,
  ...SILHOUETTES_DRESS,
] as const;
export type Silhouette = (typeof SILHOUETTES)[number];

export const LENGTHS = [
  'cropped',
  'regular',
  'longline',
  'ankle',
  'full',
  'mini',
  'midi',
  'maxi',
] as const;
export type Length = (typeof LENGTHS)[number];

export const RISES = ['low', 'mid', 'high'] as const;
export type Rise = (typeof RISES)[number];

export const FITS = ['skinny', 'slim', 'regular', 'relaxed', 'oversized'] as const;
export type Fit = (typeof FITS)[number];

export const PATTERNS = [
  'solid',
  'stripes',
  'checks',
  'graphic',
  'print',
  'logo',
  'denim_wash',
  'other',
] as const;
export type Pattern = (typeof PATTERNS)[number];

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = (typeof SEASONS)[number];

export const FORMALITY_MIN = 1;
export const FORMALITY_MAX = 5;
export type Formality = 1 | 2 | 3 | 4 | 5;

export const COLORS = [
  'black',
  'white',
  'off_white',
  'grey',
  'charcoal',
  'navy',
  'light_blue',
  'blue',
  'denim_dark',
  'beige',
  'cream',
  'camel',
  'brown',
  'dark_brown',
  'olive',
  'khaki',
  'green',
  'burgundy',
  'red',
  'pink',
  'purple',
  'yellow',
  'orange',
  'silver',
  'gold',
  'multicolor',
] as const;
export type ColorName = (typeof COLORS)[number];

export const ITEM_SOURCES = ['photo', 'tag', 'email', 'manual'] as const;
export type ItemSource = (typeof ITEM_SOURCES)[number];

export const OUTFIT_SOURCES = ['manual', 'ai_daily', 'inspo'] as const;
export type OutfitSource = (typeof OUTFIT_SOURCES)[number];

export const OCCASIONS = ['work', 'casual', 'date', 'going_out', 'sport', 'formal'] as const;
export type Occasion = (typeof OCCASIONS)[number];
