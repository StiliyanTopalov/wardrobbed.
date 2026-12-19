/**
 * Опашка за добавяне на дрехи (batch).
 * Всяка снимка: махане на фон → качване → AI етикети → чака преглед → запис.
 * Обработваме ПО ЕДНА снимка наведнъж — махането на фон е тежко за телефона.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { useAuth } from '@/lib/auth';
import { extensionFor, processClothingPhoto } from '@/lib/images/process';
import { applyAiTags, emptyDraft, type DraftState } from '@/lib/itemDraft';
import { createItem, tagItem, TagItemError } from '@/lib/items';
import { fetchProfile, type Profile } from '@/lib/profile';
import { removeFiles, uploadImage } from '@/lib/storage';

export type EntryStatus =
  'queued' | 'removing_bg' | 'uploading' | 'tagging' | 'ready' | 'saving' | 'saved' | 'error';

export type QueueEntry = {
  id: string; // = бъдещото items.id
  file: Blob;
  previewUrl: string;
  cutoutUrl?: string;
  status: EntryStatus;
  progress?: number;
  error?: string;
  /** Предупреждение, когато AI етикетите не са се получили (може да се попълни ръчно). */
  tagWarning?: string;
  imagePath?: string;
  originalImagePath?: string;
  form?: DraftState;
};

type QueueApi = {
  entries: QueueEntry[];
  addFiles: (files: Blob[]) => void;
  updateForm: (id: string, form: DraftState) => void;
  save: (id: string) => Promise<void>;
  discard: (id: string) => Promise<void>;
  retry: (id: string) => void;
  clearFinished: () => void;
  profile: Profile | null;
};

const Ctx = createContext<QueueApi | null>(null);

export function useAddQueue(): QueueApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAddQueue outside AddQueueProvider');
  return v;
}

const newId = () => globalThis.crypto.randomUUID();

export function AddQueueProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const [entries, setEntries] = useState<QueueEntry[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const busy = useRef(false);

  const patch = useCallback((id: string, p: Partial<QueueEntry>) => {
    setEntries((xs) => xs.map((e) => (e.id === id ? { ...e, ...p } : e)));
  }, []);

  useEffect(() => {
    if (userId)
      fetchProfile()
        .then(setProfile)
        .catch(() => undefined);
  }, [userId]);

  const processEntry = useCallback(
    async (entry: QueueEntry, uid: string, prof: Profile | null) => {
      try {
        patch(entry.id, { status: 'removing_bg', progress: 0, error: undefined });
        const img = await processClothingPhoto(entry.file, (stage, fraction) =>
          patch(entry.id, {
            progress: stage === 'download' ? fraction * 0.5 : 0.5 + fraction * 0.5,
          }),
        );
        const cutoutUrl = URL.createObjectURL(img.cutout);
        patch(entry.id, { status: 'uploading', cutoutUrl, progress: undefined });

        const base = `${uid}/${entry.id}`;
        const originalImagePath = `${base}/original.${extensionFor(img.original)}`;
        const imagePath = `${base}/cutout.${extensionFor(img.cutout)}`;
        // Последователно, не паралелно — по-щадящо за мобилна мрежа и памет.
        await (async () => {
          await uploadImage('items', imagePath, img.cutout);
          await uploadImage('items', originalImagePath, img.original);
        })().catch((e: unknown) => {
          throw new Error(`Качване: ${e instanceof Error ? e.message : String(e)}`);
        });
        patch(entry.id, { status: 'tagging', imagePath, originalImagePath });

        let form: DraftState = { draft: emptyDraft(), meta: {}, userEdited: [] };
        let tagWarning: string | undefined;
        try {
          const { tags, model } = await tagItem({
            imageBase64: img.aiImageBase64,
            mediaType: img.aiMediaType,
          });
          const r = applyAiTags(form.draft, tags, [], prof, model);
          form = { draft: r.draft, meta: r.meta, userEdited: [] };
          if (!tags.is_clothing)
            tagWarning = 'AI не разпозна дреха на снимката — провери етикетите.';
        } catch (err) {
          // Без AI етикети пак може да се запази ръчно.
          tagWarning = `AI етикетите не се получиха: ${
            err instanceof TagItemError ? err.message : 'неизвестна грешка'
          } Попълни ги ръчно.`;
        }
        if (img.bgError) {
          const bg = `Фонът не беше махнат (${img.bgError}) — запазва се снимката както е.`;
          tagWarning = tagWarning ? `${bg} ${tagWarning}` : bg;
        }
        patch(entry.id, { status: 'ready', form, tagWarning });
      } catch (err) {
        console.error(err);
        patch(entry.id, {
          status: 'error',
          error: err instanceof Error ? err.message : 'Обработката не успя.',
        });
      }
    },
    [patch],
  );

  // Работник: взима следващата чакаща снимка, когато няма друга в обработка.
  useEffect(() => {
    if (busy.current || !userId) return;
    const next = entries.find((e) => e.status === 'queued');
    if (!next) return;
    busy.current = true;
    // Свеж профил (размерите може да са сменени) → правилен fit.
    void fetchProfile()
      .catch(() => profile)
      .then((p) => {
        setProfile(p);
        return processEntry(next, userId, p);
      })
      .finally(() => {
        busy.current = false;
        setEntries((xs) => [...xs]); // събужда ефекта за следващата
      });
  }, [entries, userId, profile, processEntry]);

  const addFiles = useCallback((files: Blob[]) => {
    const added = files.map<QueueEntry>((file) => ({
      id: newId(),
      file,
      previewUrl: URL.createObjectURL(file),
      status: 'queued',
    }));
    setEntries((xs) => [...xs, ...added]);
  }, []);

  const updateForm = useCallback((id: string, form: DraftState) => patch(id, { form }), [patch]);

  const save = useCallback(
    async (id: string) => {
      const e = entries.find((x) => x.id === id);
      if (!e?.form || !e.imagePath || !e.originalImagePath) return;
      patch(id, { status: 'saving' });
      try {
        await createItem({
          id,
          draft: e.form.draft,
          meta: e.form.meta,
          userEdited: e.form.userEdited,
          imagePath: e.imagePath,
          originalImagePath: e.originalImagePath,
        });
        patch(id, { status: 'saved' });
      } catch (err) {
        patch(id, { status: 'ready', tagWarning: `Записът не успя: ${(err as Error).message}` });
        throw err;
      }
    },
    [entries, patch],
  );

  const discard = useCallback(
    async (id: string) => {
      const e = entries.find((x) => x.id === id);
      setEntries((xs) => xs.filter((x) => x.id !== id));
      if (!e) return;
      URL.revokeObjectURL(e.previewUrl);
      if (e.cutoutUrl) URL.revokeObjectURL(e.cutoutUrl);
      // Снимките вече са качени → махаме ги, за да не остават сираци.
      await removeFiles(
        'items',
        [e.imagePath, e.originalImagePath].filter((p): p is string => !!p),
      ).catch(() => undefined);
    },
    [entries],
  );

  const retry = useCallback(
    (id: string) => patch(id, { status: 'queued', error: undefined }),
    [patch],
  );

  const clearFinished = useCallback(() => {
    setEntries((xs) => {
      for (const e of xs.filter((x) => x.status === 'saved')) {
        URL.revokeObjectURL(e.previewUrl);
        if (e.cutoutUrl) URL.revokeObjectURL(e.cutoutUrl);
      }
      return xs.filter((x) => x.status !== 'saved');
    });
  }, []);

  const value = useMemo(
    () => ({ entries, addFiles, updateForm, save, discard, retry, clearFinished, profile }),
    [entries, addFiles, updateForm, save, discard, retry, clearFinished, profile],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
