/**
 * Таксономия на дрехите. ТРЯБВА да съвпада с check constraints в
 * supabase/migrations/*_init.sql. Ако променяш тук — добави миграция.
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

// ---------------------------------------------------------------------------
// Етикети на български за UI
// ---------------------------------------------------------------------------

export const CATEGORY_LABELS: Record<Category, string> = {
  top: 'Горнище',
  bottom: 'Долнище',
  outerwear: 'Връхна дреха',
  dress: 'Рокля',
  footwear: 'Обувки',
  bag: 'Чанта',
  accessory: 'Аксесоар',
};

export const SUBCATEGORY_LABELS: Record<string, string> = {
  tshirt: 'Тениска',
  shirt: 'Риза',
  polo: 'Поло',
  sweater: 'Пуловер',
  hoodie: 'Суитшърт с качулка',
  sweatshirt: 'Суитшърт',
  tank: 'Потник',
  blouse: 'Блуза',
  jeans: 'Дънки',
  trousers: 'Панталон',
  chinos: 'Чино',
  shorts: 'Къси панталони',
  skirt: 'Пола',
  joggers: 'Долнище на анцуг',
  cargo: 'Карго',
  jacket: 'Яке',
  blazer: 'Сако',
  coat: 'Палто',
  puffer: 'Пухенка',
  bomber: 'Бомбър',
  leather_jacket: 'Кожено яке',
  overshirt: 'Овършърт',
  vest: 'Елек',
  sneakers: 'Кецове',
  boots: 'Боти',
  loafers: 'Мокасини',
  derby: 'Дерби',
  sandals: 'Сандали',
  heels: 'Токчета',
  cap: 'Шапка с козирка',
  beanie: 'Зимна шапка',
  belt: 'Колан',
  scarf: 'Шал',
  sunglasses: 'Слънчеви очила',
  watch: 'Часовник',
  jewelry: 'Бижу',
};

export const SILHOUETTE_LABELS: Record<Silhouette, string> = {
  skinny: 'Skinny',
  slim: 'Slim',
  straight: 'Прав',
  tapered: 'Стеснен надолу',
  wide_leg: 'Широк крачол',
  baggy: 'Baggy',
  balloon: 'Balloon',
  barrel: 'Barrel',
  flare: 'Клош',
  bootcut: 'Bootcut',
  carrot: 'Морков',
  fitted: 'Прилепнал',
  regular: 'Стандартен',
  boxy: 'Boxy',
  dropped_shoulder: 'Паднало рамо',
  cropped_boxy: 'Къс boxy',
  longline: 'Удължен',
  a_line: 'А-силует',
  bodycon: 'Bodycon',
  slip: 'Slip',
  pleated: 'Плисиран',
  wrap: 'Прехвърлен',
};

export const LENGTH_LABELS: Record<Length, string> = {
  cropped: 'Къса',
  regular: 'Стандартна',
  longline: 'Удължена',
  ankle: 'До глезена',
  full: 'Цяла дължина',
  mini: 'Мини',
  midi: 'Миди',
  maxi: 'Макси',
};

export const RISE_LABELS: Record<Rise, string> = {
  low: 'Ниска талия',
  mid: 'Средна талия',
  high: 'Висока талия',
};

export const FIT_LABELS: Record<Fit, string> = {
  skinny: 'Много тясно',
  slim: 'Тясно',
  regular: 'Нормално',
  relaxed: 'Свободно',
  oversized: 'Oversized',
};

export const PATTERN_LABELS: Record<Pattern, string> = {
  solid: 'Едноцветно',
  stripes: 'Райе',
  checks: 'Каре',
  graphic: 'Графика',
  print: 'Принт',
  logo: 'Лого',
  denim_wash: 'Денимно изпиране',
  other: 'Друго',
};

export const SEASON_LABELS: Record<Season, string> = {
  spring: 'Пролет',
  summer: 'Лято',
  autumn: 'Есен',
  winter: 'Зима',
};

export const FORMALITY_LABELS: Record<Formality, string> = {
  1: 'Спорт / вкъщи',
  2: 'Ежедневно',
  3: 'Smart casual',
  4: 'Делово',
  5: 'Официално',
};

export const OCCASION_LABELS: Record<Occasion, string> = {
  work: 'Работа',
  casual: 'Ежедневно',
  date: 'Среща',
  going_out: 'Излизане',
  sport: 'Спорт',
  formal: 'Официално',
};

/** Български етикет + hex за мостра на цвета. */
export const COLOR_INFO: Record<ColorName, { label: string; hex: string }> = {
  black: { label: 'Черно', hex: '#111111' },
  white: { label: 'Бяло', hex: '#FFFFFF' },
  off_white: { label: 'Мръсно бяло', hex: '#F4F1E8' },
  grey: { label: 'Сиво', hex: '#9A9A9A' },
  charcoal: { label: 'Графит', hex: '#3C3C3C' },
  navy: { label: 'Тъмносиньо', hex: '#1F2A44' },
  light_blue: { label: 'Светлосиньо', hex: '#A9C6E3' },
  blue: { label: 'Синьо', hex: '#2F5FA7' },
  denim_dark: { label: 'Тъмен деним', hex: '#2C3E5C' },
  beige: { label: 'Бежово', hex: '#D9C8A9' },
  cream: { label: 'Кремаво', hex: '#F1E6CC' },
  camel: { label: 'Камел', hex: '#B88A55' },
  brown: { label: 'Кафяво', hex: '#7A5232' },
  dark_brown: { label: 'Тъмнокафяво', hex: '#4A3020' },
  olive: { label: 'Маслинено', hex: '#6B6B3A' },
  khaki: { label: 'Каки', hex: '#A79D74' },
  green: { label: 'Зелено', hex: '#3F7A4A' },
  burgundy: { label: 'Бордо', hex: '#6D1F2C' },
  red: { label: 'Червено', hex: '#C0322B' },
  pink: { label: 'Розово', hex: '#E8A6B8' },
  purple: { label: 'Лилаво', hex: '#6E4A8E' },
  yellow: { label: 'Жълто', hex: '#E9C844' },
  orange: { label: 'Оранжево', hex: '#E07B2E' },
  silver: { label: 'Сребристо', hex: '#C0C0C0' },
  gold: { label: 'Златисто', hex: '#C9A443' },
  multicolor: { label: 'Многоцветно', hex: '#888888' },
};
