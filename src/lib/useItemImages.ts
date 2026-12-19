import { useEffect, useState } from 'react';

import { signedUrls } from './storage';

type WithImage = { id: string; image_path: string | null };

/** item_id → signed URL на изрязаната снимка (кеширано в storage.ts). */
export function useItemImages(items: readonly WithImage[]): Map<string, string> {
  const [urls, setUrls] = useState<Map<string, string>>(() => new Map());
  const key = items.map((i) => `${i.id}:${i.image_path ?? ''}`).join(',');

  useEffect(() => {
    const withPath = items.filter((i): i is WithImage & { image_path: string } => !!i.image_path);
    if (withPath.length === 0) return;
    let alive = true;
    signedUrls(
      'items',
      withPath.map((i) => i.image_path),
    )
      .then((byPath) => {
        if (!alive) return;
        const next = new Map<string, string>();
        for (const i of withPath) {
          const url = byPath.get(i.image_path);
          if (url) next.set(i.id, url);
        }
        setUrls(next);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
    // key обобщава items — не искаме нова заявка при всеки нов масив със същото съдържание.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return urls;
}
