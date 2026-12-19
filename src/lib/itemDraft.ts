/**
 * Чернова на дреха (форма за преглед/редакция) + сливане с AI етикети.
 * Правило: поле в user_edited_fields НИКОГА не се презаписва от AI.
 */
import type { TagItemResult } from '../../supabase/functions/_shared/tagItem';
import type { Database, Json } from './database.types';
import { resolveFit, type SizeProfile } from './fit';
import type {
  Category,
  ColorName,
  Fit,
  Length,
  Pattern,
  Rise,
  Season,
  Silhouette,
} from './taxonomy';

export type ItemRow = Database['public']['Tables']['items']['Row'];

export type ItemDraft = {
  name: string;
  category: Category;
  subcategory: string | null;
  silhouette: Silhouette | null;
  length: Length | null;
  rise: Rise | null;
  fit: Fit | null;
  pattern: Pattern | null;
  colors: ColorName[];
  material: string | null;
  brand: string | null;
  size: string | null;
  formality: number | null;
  season: Season[];
  price: number | null;
  currency: string;
  purchase_date: string | null;
  notes: string | null;
};
export type DraftField = keyof ItemDraft;

/** Какво пазим в items.ai_tags. */
export type AiTagsMeta = {
  model?: string;
  tags?: TagItemResult;
  /** Увереност по поле на черновата (fit е отделно, според fit_source). */
  confidence?: Partial<Record<DraftField, number>>;
  fit_source?: 'size' | 'ai' | null;
};

export const LOW_CONFIDENCE = 0.6;

/** Полета, които AI попълва. */
const AI_FIELDS = [
  'name',
  'category',
  'subcategory',
  'silhouette',
  'length',
  'rise',
  'pattern',
  'colors',
  'material',
  'formality',
  'season',
] as const satisfies readonly (DraftField & keyof TagItemResult)[];

export function emptyDraft(): ItemDraft {
  return {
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
    notes: null,
  };
}

/** Слива AI етикетите в черновата, без да пипа ръчно поправените полета. */
export function applyAiTags(
  draft: ItemDraft,
  tags: TagItemResult,
  userEdited: readonly string[],
  profile: SizeProfile | null,
  model?: string,
): { draft: ItemDraft; meta: AiTagsMeta } {
  const edited = new Set(userEdited);
  const next: ItemDraft = { ...draft };
  const confidence: Partial<Record<DraftField, number>> = {};

  for (const field of AI_FIELDS) {
    const c = tags.confidence[field];
    if (c !== undefined) confidence[field] = c;
    if (edited.has(field)) continue;
    // Присвояване по поле; типовете на TagItemResult и ItemDraft съвпадат за AI_FIELDS.
    (next as Record<DraftField, unknown>)[field] = tags[field];
  }
  if (next.category !== 'bottom' && !edited.has('rise')) next.rise = null;

  let fitSource: AiTagsMeta['fit_source'] = null;
  if (!edited.has('fit')) {
    const r = resolveFit({
      category: next.category,
      itemSize: next.size,
      profile,
      aiGuess: tags.fit_guess,
      aiConfidence: tags.confidence.fit_guess ?? null,
    });
    next.fit = r.fit;
    fitSource = r.source;
    confidence.fit = r.confidence;
  }

  return { draft: next, meta: { model, tags, confidence, fit_source: fitSource } };
}

/** Преизчислява fit след промяна на размер/категория (ако не е ръчно поправен). */
export function recomputeFit(
  draft: ItemDraft,
  meta: AiTagsMeta,
  userEdited: readonly string[],
  profile: SizeProfile | null,
): { draft: ItemDraft; meta: AiTagsMeta } {
  if (userEdited.includes('fit')) return { draft, meta };
  const r = resolveFit({
    category: draft.category,
    itemSize: draft.size,
    profile,
    aiGuess: meta.tags?.fit_guess ?? null,
    aiConfidence: meta.tags?.confidence.fit_guess ?? null,
  });
  return {
    draft: { ...draft, fit: r.fit },
    meta: { ...meta, fit_source: r.source, confidence: { ...meta.confidence, fit: r.confidence } },
  };
}

export function isLowConfidence(
  field: DraftField,
  meta: AiTagsMeta | null,
  userEdited: readonly string[],
): boolean {
  if (!meta || userEdited.includes(field)) return false;
  const c = meta.confidence?.[field];
  return c !== undefined && c < LOW_CONFIDENCE;
}

export function draftFromRow(row: ItemRow): ItemDraft {
  return {
    name: row.name,
    category: row.category as Category,
    subcategory: row.subcategory,
    silhouette: row.silhouette as Silhouette | null,
    length: row.length as Length | null,
    rise: row.rise as Rise | null,
    fit: row.fit as Fit | null,
    pattern: row.pattern as Pattern | null,
    colors: row.colors as ColorName[],
    material: row.material,
    brand: row.brand,
    size: row.size,
    formality: row.formality,
    season: row.season as Season[],
    price: row.price,
    currency: row.currency,
    purchase_date: row.purchase_date,
    notes: row.notes,
  };
}

export function metaFromRow(row: ItemRow): AiTagsMeta {
  return (row.ai_tags ?? {}) as AiTagsMeta;
}

/** ai_tags е jsonb NOT NULL → винаги обект. */
export function metaToJson(meta: AiTagsMeta): { [key: string]: Json | undefined } {
  return meta as unknown as { [key: string]: Json | undefined };
}

/** Състоянието на формата: чернова + AI мета + кои полета съм поправил. */
export type DraftState = { draft: ItemDraft; meta: AiTagsMeta; userEdited: string[] };

/**
 * Ръчна промяна на поле: маркира го като user-edited (AI няма да го пипа)
 * и при смяна на размер/категория преизчислява fit.
 */
export function editField<K extends DraftField>(
  state: DraftState,
  field: K,
  value: ItemDraft[K],
  profile: SizeProfile | null,
): DraftState {
  const userEdited = state.userEdited.includes(field)
    ? state.userEdited
    : [...state.userEdited, field];
  const draft: ItemDraft = { ...state.draft, [field]: value };
  if (field === 'category' && value !== 'bottom') draft.rise = null;

  if (field === 'size' || field === 'category') {
    const r = recomputeFit(draft, state.meta, userEdited, profile);
    return { draft: r.draft, meta: r.meta, userEdited };
  }
  return { draft, meta: state.meta, userEdited };
}
