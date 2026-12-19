/** Заявки за аутфити и носене. Всичко минава през RLS (само моите редове). */
import type { Tables } from './database.types';
import { localISODate, normalizeZ, type Placement } from './outfitCanvas';
import { removeFiles, uploadImage } from './storage';
import { supabase } from './supabase';

export type OutfitRow = Tables<'outfits'>;
export type Outfit = OutfitRow & { placements: Placement[] };
export type WearLog = Tables<'wear_logs'>;

const OUTFIT_SELECT = '*, outfit_items(item_id, x, y, scale, rotation, z)';

type RowWithItems = OutfitRow & { outfit_items: Placement[] };
const toOutfit = ({ outfit_items, ...row }: RowWithItems): Outfit => ({
  ...row,
  placements: normalizeZ(outfit_items),
});

export async function listOutfits(): Promise<Outfit[]> {
  const { data, error } = await supabase
    .from('outfits')
    .select(OUTFIT_SELECT)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as RowWithItems[]).map(toOutfit);
}

export async function getOutfit(id: string): Promise<Outfit | null> {
  const { data, error } = await supabase
    .from('outfits')
    .select(OUTFIT_SELECT)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data ? toOutfit(data as RowWithItems) : null;
}

/** Аутфитите, в които участва дадена дреха (за детайла на дрехата). */
export async function outfitsWithItem(itemId: string): Promise<Outfit[]> {
  const { data, error } = await supabase
    .from('outfit_items')
    .select('outfit_id')
    .eq('item_id', itemId);
  if (error) throw error;
  const ids = data.map((r) => r.outfit_id);
  if (ids.length === 0) return [];
  const res = await supabase
    .from('outfits')
    .select(OUTFIT_SELECT)
    .in('id', ids)
    .order('created_at', { ascending: false });
  if (res.error) throw res.error;
  return (res.data as RowWithItems[]).map(toOutfit);
}

export type SaveOutfitInput = {
  /** null → нов аутфит. */
  id: string | null;
  userId: string;
  name: string;
  occasion: string | null;
  season: string[];
  placements: Placement[];
  /** Готова cover снимка (web); null → без cover (native засега). */
  cover: Blob | null;
  previousCoverPath: string | null;
};

/**
 * Записва аутфит + позициите. Cover-ът е под нов път при всеки запис
 * (иначе кешираният signed URL ще показва старата снимка), старият се трие.
 */
export async function saveOutfit(input: SaveOutfitInput): Promise<string> {
  const id = input.id ?? globalThis.crypto.randomUUID();
  const fields = { name: input.name, occasion: input.occasion, season: input.season };

  if (input.id) {
    const { error } = await supabase.from('outfits').update(fields).eq('id', id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from('outfits').insert({ id, ...fields, source: 'manual' });
    if (error) throw error;
  }

  // Позициите: изтрий и вмъкни наново (няколко реда — по-просто от diff).
  const del = await supabase.from('outfit_items').delete().eq('outfit_id', id);
  if (del.error) throw del.error;
  if (input.placements.length > 0) {
    const rows = normalizeZ(input.placements).map((p) => ({ outfit_id: id, ...p }));
    const ins = await supabase.from('outfit_items').insert(rows);
    if (ins.error) throw ins.error;
  }

  if (input.cover) {
    const ext = input.cover.type === 'image/png' ? 'png' : 'webp';
    const path = `${input.userId}/${id}/${Date.now()}.${ext}`;
    await uploadImage('outfit-covers', path, input.cover);
    const { error } = await supabase
      .from('outfits')
      .update({ cover_image_path: path })
      .eq('id', id);
    if (error) throw error;
    if (input.previousCoverPath && input.previousCoverPath !== path) {
      await removeFiles('outfit-covers', [input.previousCoverPath]).catch(() => undefined);
    }
  }
  return id;
}

export async function deleteOutfit(outfit: OutfitRow): Promise<void> {
  const { error } = await supabase.from('outfits').delete().eq('id', outfit.id);
  if (error) throw error;
  if (outfit.cover_image_path) {
    await removeFiles('outfit-covers', [outfit.cover_image_path]).catch(() => undefined);
  }
}

// ---------------------------------------------------------------------------
// Носене (wear_logs)
// ---------------------------------------------------------------------------

/** Днешният запис за този аутфит / тази дреха, ако има. */
export async function findTodayWear(
  target: { outfitId: string } | { itemId: string },
): Promise<WearLog | null> {
  let q = supabase.from('wear_logs').select('*').eq('date', localISODate());
  q =
    'outfitId' in target
      ? q.eq('outfit_id', target.outfitId)
      : q.contains('item_ids', [target.itemId]);
  const { data, error } = await q.limit(1).maybeSingle();
  if (error) throw error;
  return data;
}

export async function logWear(args: {
  outfitId: string | null;
  itemIds: string[];
}): Promise<WearLog> {
  const { data, error } = await supabase
    .from('wear_logs')
    .insert({ date: localISODate(), outfit_id: args.outfitId, item_ids: args.itemIds })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function deleteWear(id: string): Promise<void> {
  const { error } = await supabase.from('wear_logs').delete().eq('id', id);
  if (error) throw error;
}
