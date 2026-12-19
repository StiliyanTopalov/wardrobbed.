import {
  normalizeTagResult,
  TagItemModelSchema,
  type TagItemModelOutput,
} from '../../../supabase/functions/_shared/tagItem';
import { applyAiTags, editField, emptyDraft, isLowConfidence, recomputeFit } from '../itemDraft';

const conf = {
  category: 0.95,
  subcategory: 0.9,
  silhouette: 0.85,
  length: 0.8,
  rise: 0.7,
  fit_guess: 0.4,
  colors: 0.9,
  pattern: 0.9,
  material: 0.5,
  formality: 0.8,
  season: 0.7,
};

const modelOutput: TagItemModelOutput = {
  is_clothing: true,
  name: '  Светли wide-leg дънки с висока талия ',
  category: 'bottom',
  subcategory: 'Wide Leg Jeans',
  silhouette: 'wide_leg',
  length: 'full',
  rise: 'high',
  fit_guess: 'relaxed',
  colors: ['light_blue', 'light_blue', 'white', 'beige', 'black'],
  pattern: 'denim_wash',
  material: 'denim',
  formality: 7,
  season: ['spring', 'autumn', 'autumn'],
  confidence: conf,
};

describe('normalizeTagResult', () => {
  const r = normalizeTagResult(modelOutput);
  it('cleans name, subcategory, colors, season, formality', () => {
    expect(r.name).toBe('Светли wide-leg дънки с висока талия');
    expect(r.subcategory).toBe('wide_leg_jeans');
    expect(r.colors).toEqual(['light_blue', 'white', 'beige']);
    expect(r.season).toEqual(['spring', 'autumn']);
    expect(r.formality).toBe(5);
  });
  it('drops rise for non-bottoms', () => {
    expect(normalizeTagResult({ ...modelOutput, category: 'top' }).rise).toBeNull();
  });
  it('schema rejects values outside the taxonomy', () => {
    expect(TagItemModelSchema.safeParse({ ...modelOutput, category: 'shoes' }).success).toBe(false);
    expect(TagItemModelSchema.safeParse({ ...modelOutput, colors: ['teal'] }).success).toBe(false);
  });
});

describe('applyAiTags', () => {
  const tags = normalizeTagResult(modelOutput);
  const profile = { size_top: 'M', size_bottom: '32' };

  it('fills AI fields and resolves fit from AI when no size', () => {
    const { draft, meta } = applyAiTags(emptyDraft(), tags, [], profile);
    expect(draft.category).toBe('bottom');
    expect(draft.silhouette).toBe('wide_leg');
    expect(draft.fit).toBe('relaxed');
    expect(meta.fit_source).toBe('ai');
    expect(isLowConfidence('fit', meta, [])).toBe(true);
    expect(isLowConfidence('silhouette', meta, [])).toBe(false);
  });

  it('never overwrites user-edited fields', () => {
    const start = { ...emptyDraft(), name: 'Моите дънки', silhouette: 'straight' as const };
    const { draft } = applyAiTags(start, tags, ['name', 'silhouette'], profile);
    expect(draft.name).toBe('Моите дънки');
    expect(draft.silhouette).toBe('straight');
    expect(draft.length).toBe('full');
  });

  it('user-edited fields are not flagged as low confidence', () => {
    const { meta } = applyAiTags(emptyDraft(), tags, [], profile);
    expect(isLowConfidence('material', meta, [])).toBe(true);
    expect(isLowConfidence('material', meta, ['material'])).toBe(false);
  });

  it('size entered later recomputes fit from size, unless fit was edited', () => {
    const first = applyAiTags(emptyDraft(), tags, [], profile);
    const withSize = { ...first.draft, size: '36' };
    expect(recomputeFit(withSize, first.meta, [], profile).draft.fit).toBe('oversized');
    expect(recomputeFit(withSize, first.meta, ['fit'], profile).draft.fit).toBe('relaxed');
  });
});

describe('editField', () => {
  const profile = { size_top: 'M', size_bottom: '32' };
  const base = applyAiTags(emptyDraft(), normalizeTagResult(modelOutput), [], profile);
  const state = { draft: base.draft, meta: base.meta, userEdited: [] as string[] };

  it('marks the field as user-edited', () => {
    const next = editField(state, 'silhouette', 'straight', profile);
    expect(next.draft.silhouette).toBe('straight');
    expect(next.userEdited).toEqual(['silhouette']);
  });

  it('entering a size recomputes fit from size', () => {
    const next = editField(state, 'size', '34', profile);
    expect(next.draft.fit).toBe('relaxed');
    expect(next.meta.fit_source).toBe('size');
  });

  it('a manually set fit survives a later size change', () => {
    const manual = editField(state, 'fit', 'oversized', profile);
    const next = editField(manual, 'size', '32', profile);
    expect(next.draft.fit).toBe('oversized');
  });

  it('switching away from bottom clears rise', () => {
    expect(editField(state, 'category', 'top', profile).draft.rise).toBeNull();
  });
});
