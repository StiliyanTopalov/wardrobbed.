/**
 * Таксономия: стойностите живеят в supabase/functions/_shared/taxonomy.ts
 * (споделени с Edge Functions). Тук са само българските етикети за UI.
 */
import type {
  Category,
  ColorName,
  Fit,
  Formality,
  Length,
  Occasion,
  Pattern,
  Rise,
  Season,
  Silhouette,
} from '../../supabase/functions/_shared/taxonomy';

export * from '../../supabase/functions/_shared/taxonomy';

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
