/**
 * Private Storage: качване под {user_id}/... и показване чрез signed URLs.
 * Signed URL-ите се кешират в паметта, за да не ги искаме при всеки рендер.
 */
import { supabase } from './supabase';

export type Bucket = 'items' | 'inspirations' | 'outfit-covers';

const TTL_SECONDS = 60 * 60; // 1 час
const REFRESH_MARGIN_MS = 5 * 60 * 1000;

type CacheEntry = { url: string; expiresAt: number };
const cache = new Map<string, CacheEntry>();
const key = (bucket: Bucket, path: string) => `${bucket}/${path}`;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Качване. Пращаме суров ArrayBuffer (не FormData с Blob): iOS Safari понякога
 * прекъсва multipart качвания с „Load failed“. При мрежов срив (не при отказ от
 * сървъра) опитваме още 2 пъти.
 */
export async function uploadImage(bucket: Bucket, path: string, blob: Blob): Promise<void> {
  const body = await blob.arrayBuffer();
  const contentType = blob.type || 'image/jpeg';
  for (let attempt = 0; ; attempt++) {
    const { error } = await supabase.storage
      .from(bucket)
      .upload(path, body, { contentType, upsert: true });
    if (!error) return;
    // StorageApiError = сървърът отговори (права, размер…) → няма смисъл от повторение.
    const networkFailure = error.name !== 'StorageApiError';
    if (!networkFailure || attempt >= 2) throw error;
    await sleep(800 * (attempt + 1));
  }
}

export async function removeFiles(bucket: Bucket, paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  await supabase.storage.from(bucket).remove(paths);
  for (const p of paths) cache.delete(key(bucket, p));
}

function cached(bucket: Bucket, path: string): string | null {
  const hit = cache.get(key(bucket, path));
  return hit && hit.expiresAt - REFRESH_MARGIN_MS > Date.now() ? hit.url : null;
}

/** Signed URL-и за много пътища наведнъж (за грида). Връща map path → url. */
export async function signedUrls(bucket: Bucket, paths: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const missing: string[] = [];
  for (const p of new Set(paths)) {
    const url = cached(bucket, p);
    if (url) out.set(p, url);
    else missing.push(p);
  }
  if (missing.length > 0) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrls(missing, TTL_SECONDS);
    if (error) throw error;
    const expiresAt = Date.now() + TTL_SECONDS * 1000;
    for (const row of data) {
      if (row.path && row.signedUrl) {
        cache.set(key(bucket, row.path), { url: row.signedUrl, expiresAt });
        out.set(row.path, row.signedUrl);
      }
    }
  }
  return out;
}

export async function signedUrl(bucket: Bucket, path: string): Promise<string | null> {
  return (await signedUrls(bucket, [path])).get(path) ?? null;
}
