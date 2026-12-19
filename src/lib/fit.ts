/**
 * Логика за `fit` (SPEC т. 4.2). Чисти функции — покрити с тестове.
 *
 * 1. Има размер на дрехата + моят обичаен размер → изчисляваме по разликата.
 * 2. Иначе → AI предположение (ниско доверие).
 * 3. Ръчно поправеното НЕ се пипа (това се гарантира от извикващия код
 *    чрез user_edited_fields).
 */
import type { Category, Fit } from './taxonomy';

const LETTER_SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'] as const;
const LETTER_ALIASES: Record<string, string> = {
  '2XS': 'XXS',
  '2XL': 'XXL',
  '3XL': 'XXXL',
  XXXXL: 'XXXL',
  '4XL': 'XXXL',
};

type ParsedSize = { kind: 'letter'; index: number } | { kind: 'number'; value: number };

/** 'M', 'm', ' xl ', '2XL', '32', 'W32', '32/34', 'EU 48' → нормализиран размер. */
export function parseSize(raw: string | null | undefined): ParsedSize | null {
  if (!raw) return null;
  const s = raw.trim().toUpperCase();
  if (!s) return null;

  const letter = LETTER_ALIASES[s] ?? s;
  const index = (LETTER_SIZES as readonly string[]).indexOf(letter);
  if (index >= 0) return { kind: 'letter', index };

  // Първото число: 'W32 L34' → 32, '32/34' → 32, 'EU 48' → 48.
  const match = s.match(/\d+(?:[.,]\d+)?/);
  if (match) return { kind: 'number', value: Number(match[0].replace(',', '.')) };
  return null;
}

/**
 * Колко "размера" е дрехата над (+) / под (−) моя.
 * Числови размери (талия в инчове, EU 44/46/48…) растат през 2 → 1 стъпка = 2 единици;
 * половин стъпка се закръгля към нула (31 спрямо 30 → 0).
 * Различни системи (буквен срещу числов) → null.
 */
export function sizeSteps(itemSize: string | null | undefined, mySize: string | null | undefined) {
  const a = parseSize(itemSize);
  const b = parseSize(mySize);
  if (!a || !b || a.kind !== b.kind) return null;
  if (a.kind === 'letter' && b.kind === 'letter') return a.index - b.index;
  if (a.kind === 'number' && b.kind === 'number') return Math.trunc((a.value - b.value) / 2) || 0; // без -0
  return null;
}

export function fitFromSteps(steps: number): Fit {
  if (steps >= 2) return 'oversized';
  if (steps === 1) return 'relaxed';
  if (steps === 0) return 'regular';
  if (steps === -1) return 'slim';
  return 'skinny';
}

export type SizeProfile = { size_top: string | null; size_bottom: string | null };

/** Кой мой размер е релевантен за категорията; null = fit не се прилага. */
export function profileSizeFor(category: Category, profile: SizeProfile | null): string | null {
  if (!profile) return null;
  switch (category) {
    case 'top':
    case 'outerwear':
    case 'dress':
      return profile.size_top;
    case 'bottom':
      return profile.size_bottom;
    default:
      return null;
  }
}

/** Категории, за които "прилягане" няма смисъл. */
export function fitApplies(category: Category): boolean {
  return category !== 'footwear' && category !== 'bag' && category !== 'accessory';
}

export type FitResolution = {
  fit: Fit | null;
  source: 'size' | 'ai' | null;
  /** 1 при изчислено от размер; AI увереност иначе. */
  confidence: number;
};

export function resolveFit(args: {
  category: Category;
  itemSize: string | null;
  profile: SizeProfile | null;
  aiGuess: Fit | null;
  aiConfidence: number | null;
}): FitResolution {
  if (!fitApplies(args.category)) return { fit: null, source: null, confidence: 1 };

  const steps = sizeSteps(args.itemSize, profileSizeFor(args.category, args.profile));
  if (steps !== null) return { fit: fitFromSteps(steps), source: 'size', confidence: 1 };

  if (args.aiGuess) {
    // AI не знае тялото ми → винаги ниско доверие, дори моделът да е "сигурен".
    return { fit: args.aiGuess, source: 'ai', confidence: Math.min(args.aiConfidence ?? 0.4, 0.5) };
  }
  return { fit: null, source: null, confidence: 0 };
}
