/** Заявки за дрехи. Всичко минава през RLS (само моите редове). */
import type { TagItemResult } from '../../supabase/functions/_shared/tagItem';
import { metaToJson, type AiTagsMeta, type ItemDraft, type ItemRow } from './itemDraft';
import { removeFiles } from './storage';
import { supabase } from './supabase';

export type ItemWithStats = ItemRow & { wear_count: number; last_worn: string | null };

export async function listItems(opts: { archived: boolean }): Promise<ItemWithStats[]> {
  const [itemsRes, statsRes] = await Promise.all([
    supabase
      .from('items')
      .select('*')
      .eq('archived', opts.archived)
      .order('created_at', { ascending: false }),
    supabase.from('item_wear_stats').select('*'),
  ]);
  if (itemsRes.error) throw itemsRes.error;
  if (statsRes.error) throw statsRes.error;

  const stats = new Map(statsRes.data.map((s) => [s.item_id, s]));
  return itemsRes.data.map((it) => {
    const s = stats.get(it.id);
    return { ...it, wear_count: s?.wear_count ?? 0, last_worn: s?.last_worn ?? null };
  });
}

export async function getItem(id: string): Promise<ItemWithStats | null> {
  const [itemRes, statsRes] = await Promise.all([
    supabase.from('items').select('*').eq('id', id).maybeSingle(),
    supabase.from('item_wear_stats').select('*').eq('item_id', id).maybeSingle(),
  ]);
  if (itemRes.error) throw itemRes.error;
  if (!itemRes.data) return null;
  return {
    ...itemRes.data,
    wear_count: statsRes.data?.wear_count ?? 0,
    last_worn: statsRes.data?.last_worn ?? null,
  };
}

/** Дрехи по id (вкл. архивирани) — за аутфити със стари дрехи. */
export async function getItemsByIds(ids: string[]): Promise<ItemRow[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase.from('items').select('*').in('id', ids);
  if (error) throw error;
  return data;
}

export async function createItem(args: {
  id: string;
  draft: ItemDraft;
  meta: AiTagsMeta;
  userEdited: string[];
  imagePath: string;
  originalImagePath: string;
}): Promise<void> {
  const { error } = await supabase.from('items').insert({
    id: args.id,
    ...args.draft,
    image_path: args.imagePath,
    original_image_path: args.originalImagePath,
    source: 'photo',
    ai_tags: metaToJson(args.meta),
    user_edited_fields: args.userEdited,
  });
  if (error) throw error;
}

export async function updateItem(
  id: string,
  draft: ItemDraft,
  meta: AiTagsMeta,
  userEdited: string[],
): Promise<void> {
  const { error } = await supabase
    .from('items')
    .update({ ...draft, ai_tags: metaToJson(meta), user_edited_fields: userEdited })
    .eq('id', id);
  if (error) throw error;
}

export async function setArchived(id: string, archived: boolean): Promise<void> {
  const { error } = await supabase.from('items').update({ archived }).eq('id', id);
  if (error) throw error;
}

/** Изтрива дрехата и снимките ѝ (необратимо — UI-ят иска потвърждение). */
export async function deleteItem(item: ItemRow): Promise<void> {
  const { error } = await supabase.from('items').delete().eq('id', item.id);
  if (error) throw error;
  await removeFiles(
    'items',
    [item.image_path, item.original_image_path].filter((p): p is string => !!p),
  );
}

export class TagItemError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

/** Вика Edge Function tag-item. JWT-то се праща автоматично от supabase-js. */
export async function tagItem(input: {
  imageBase64: string;
  mediaType: 'image/jpeg' | 'image/png' | 'image/webp';
  brand?: string | null;
  size?: string | null;
}): Promise<{ tags: TagItemResult; model: string }> {
  const { data, error } = await supabase.functions.invoke('tag-item', {
    body: {
      image_base64: input.imageBase64,
      media_type: input.mediaType,
      brand: input.brand ?? null,
      size: input.size ?? null,
    },
  });
  if (error) {
    // FunctionsHttpError носи Response-а с нашето { error: { code, message } }.
    const ctx = (error as { context?: unknown }).context;
    if (ctx instanceof Response) {
      const body = (await ctx.json().catch(() => null)) as {
        error?: { code?: string; message?: string };
      } | null;
      throw new TagItemError(body?.error?.code ?? 'unknown', body?.error?.message ?? error.message);
    }
    throw new TagItemError('network', 'Няма връзка с AI функцията.');
  }
  return data as { tags: TagItemResult; model: string };
}
