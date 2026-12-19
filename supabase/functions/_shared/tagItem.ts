/**
 * Схема и нормализация на отговора от tag-item.
 * Импортира само 'zod' (в Deno се мапва през deno.json → npm:zod), за да
 * може да се тества с Jest в приложението.
 */
import { z } from 'zod';

import {
  CATEGORIES,
  COLORS,
  FITS,
  LENGTHS,
  PATTERNS,
  RISES,
  SEASONS,
  SILHOUETTES,
  type Category,
} from './taxonomy.ts';

const confidence = z.number().describe('0.0–1.0');

/** Това, което искаме от модела (structured output). */
export const TagItemModelSchema = z.object({
  is_clothing: z.boolean().describe('false, ако на снимката няма дреха/обувки/аксесоар за носене'),
  name: z.string().describe('Кратко описателно име на български, до ~6 думи'),
  category: z.enum(CATEGORIES),
  subcategory: z.string().nullable().describe('snake_case на английски, напр. jeans, blazer'),
  silhouette: z.enum(SILHOUETTES).nullable(),
  length: z.enum(LENGTHS).nullable(),
  rise: z.enum(RISES).nullable().describe('само за category=bottom, иначе null'),
  fit_guess: z.enum(FITS).nullable(),
  colors: z.array(z.enum(COLORS)).describe('1–3 цвята, първият е доминиращият'),
  pattern: z.enum(PATTERNS).nullable(),
  material: z.string().nullable().describe('основна материя на английски, напр. denim, wool'),
  formality: z.number().int().describe('1 = спорт/вкъщи, 3 = smart casual, 5 = официално'),
  season: z.array(z.enum(SEASONS)),
  confidence: z.object({
    category: confidence,
    subcategory: confidence,
    silhouette: confidence,
    length: confidence,
    rise: confidence,
    fit_guess: confidence,
    colors: confidence,
    pattern: confidence,
    material: confidence,
    formality: confidence,
    season: confidence,
  }),
});
export type TagItemModelOutput = z.infer<typeof TagItemModelSchema>;

/** Изчистеният резултат, който функцията връща на клиента. */
export type TagItemResult = Omit<TagItemModelOutput, 'formality' | 'confidence'> & {
  formality: number;
  confidence: Record<string, number>;
};

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

function normalizeSubcategory(sub: string | null): string | null {
  if (!sub) return null;
  const s = sub
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '');
  return s.length > 0 ? s : null;
}

/** Правила, които не оставяме на модела: консистентност и граници. */
export function normalizeTagResult(raw: TagItemModelOutput): TagItemResult {
  const category: Category = raw.category;
  const colors = [...new Set(raw.colors)].slice(0, 3);
  const season = [...new Set(raw.season)];
  const confidenceOut: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw.confidence)) confidenceOut[k] = clamp(v, 0, 1);

  return {
    ...raw,
    name: raw.name.trim().slice(0, 80),
    subcategory: normalizeSubcategory(raw.subcategory),
    rise: category === 'bottom' ? raw.rise : null,
    colors,
    season,
    formality: clamp(Math.round(raw.formality), 1, 5),
    confidence: confidenceOut,
  };
}
