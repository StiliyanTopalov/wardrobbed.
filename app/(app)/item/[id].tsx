import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { ItemForm } from '@/components/ItemForm';
import { ItemImage } from '@/components/ItemImage';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useAddQueue } from '@/features/add/AddQueue';
import { confirmAction } from '@/lib/confirm';
import {
  draftFromRow,
  editField,
  metaFromRow,
  type DraftField,
  type DraftState,
  type ItemDraft,
} from '@/lib/itemDraft';
import { deleteItem, getItem, setArchived, updateItem, type ItemWithStats } from '@/lib/items';
import { costPerWear } from '@/lib/wardrobeFilter';
import { colors, fontSize, fontWeight, radius, spacing } from '@/theme';

const money = (n: number) => `${n.toFixed(2)} лв`;

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAddQueue();
  const [item, setItem] = useState<ItemWithStats | null>(null);
  const [form, setForm] = useState<DraftState | null>(null);
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback((it: ItemWithStats | null) => {
    setItem(it);
    if (it)
      setForm({
        draft: draftFromRow(it),
        meta: metaFromRow(it),
        userEdited: it.user_edited_fields,
      });
    setDirty(false);
  }, []);

  const load = useCallback(
    () =>
      getItem(id)
        .then(apply)
        .catch((e: Error) => setError(e.message))
        .finally(() => setLoading(false)),
    [id, apply],
  );

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScreenHeader title="" />
        <ActivityIndicator style={{ marginTop: spacing.xxl }} color={colors.text} />
      </SafeAreaView>
    );
  }
  if (!item || !form) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScreenHeader title="" />
        <Text style={styles.muted}>{error ?? 'Дрехата не е намерена.'}</Text>
      </SafeAreaView>
    );
  }

  function onEdit<K extends DraftField>(field: K, value: ItemDraft[K]) {
    setForm((f) => (f ? editField(f, field, value, profile) : f));
    setDirty(true);
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const cpw = costPerWear(item.price, item.wear_count);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScreenHeader title={form.draft.name || 'Дреха'} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ItemImage path={item.image_path} style={styles.image} padding={16} />

        <View style={styles.stats}>
          <Stat
            label="Носена"
            value={`${item.wear_count} ${item.wear_count === 1 ? 'път' : 'пъти'}`}
          />
          <Stat label="Cost per wear" value={cpw === null ? '—' : money(cpw)} />
          <Stat label="Последно" value={item.last_worn ?? '—'} />
        </View>
        {item.archived ? <Text style={styles.archived}>Тази дреха е архивирана.</Text> : null}

        <ItemForm state={form} onEdit={onEdit} />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.actions}>
          <Button
            label={item.archived ? 'Върни в гардероба' : 'Архивирай'}
            variant="secondary"
            loading={busy}
            onPress={() =>
              run(async () => {
                await setArchived(item.id, !item.archived);
                router.back();
              })
            }
          />
          <Button
            label="Изтрий завинаги"
            variant="secondary"
            onPress={async () => {
              const ok = await confirmAction(
                'Изтриване',
                'Дрехата и снимките ѝ ще бъдат изтрити необратимо. Ако само не я носиш — архивирай я.',
                'Изтрий',
              );
              if (ok)
                await run(async () => {
                  await deleteItem(item);
                  router.back();
                });
            }}
          />
        </View>
        <Text style={styles.muted}>Аутфитите с тази дреха идват в Етап 2.</Text>
      </ScrollView>

      {dirty ? (
        <View style={styles.footer}>
          <View style={styles.flex}>
            <Button label="Отмени" variant="secondary" onPress={() => void load()} />
          </View>
          <View style={styles.flex}>
            <Button
              label="Запази промените"
              loading={busy}
              onPress={() =>
                run(async () => {
                  await updateItem(item.id, form.draft, form.meta, form.userEdited);
                  await load();
                })
              }
            />
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  image: { width: '100%', aspectRatio: 1 },
  stats: { flexDirection: 'row', gap: spacing.sm },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xxs,
  },
  statValue: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text },
  statLabel: { fontSize: fontSize.xs, color: colors.textMuted },
  archived: { fontSize: fontSize.sm, color: colors.warning },
  actions: { gap: spacing.sm, marginTop: spacing.lg },
  error: { color: colors.danger, fontSize: fontSize.sm },
  muted: { padding: spacing.sm, color: colors.textMuted, fontSize: fontSize.xs },
  footer: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  flex: { flex: 1 },
});
