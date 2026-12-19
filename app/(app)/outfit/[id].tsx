import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { ItemImage } from '@/components/ItemImage';
import { OutfitCanvas } from '@/components/OutfitCanvas';
import { ScreenHeader } from '@/components/ScreenHeader';
import { confirmAction } from '@/lib/confirm';
import type { ItemRow } from '@/lib/itemDraft';
import { getItemsByIds } from '@/lib/items';
import {
  deleteOutfit,
  deleteWear,
  findTodayWear,
  getOutfit,
  logWear,
  type Outfit,
  type WearLog,
} from '@/lib/outfits';
import { OCCASION_LABELS, SEASON_LABELS, type Occasion, type Season } from '@/lib/taxonomy';
import { useItemImages } from '@/lib/useItemImages';
import { colors, fontSize, fontWeight, radius, spacing } from '@/theme';

export default function OutfitDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [outfit, setOutfit] = useState<Outfit | null>(null);
  const [items, setItems] = useState<ItemRow[]>([]);
  const [todayWear, setTodayWear] = useState<WearLog | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Презарежда при всяко връщане (напр. след редакция в конструктора).
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([getOutfit(id), findTodayWear({ outfitId: id })])
        .then(async ([o, wear]) => {
          const rows = o ? await getItemsByIds(o.placements.map((p) => p.item_id)) : [];
          if (!alive) return;
          setOutfit(o);
          setItems(rows);
          setTodayWear(wear);
        })
        .catch((e: Error) => alive && setError(e.message))
        .finally(() => alive && setLoading(false));
      return () => {
        alive = false;
      };
    }, [id]),
  );

  const images = useItemImages(items);

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScreenHeader title="" />
        <ActivityIndicator style={{ marginTop: spacing.xxl }} color={colors.text} />
      </SafeAreaView>
    );
  }
  if (!outfit) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScreenHeader title="" />
        <Text style={styles.muted}>{error ?? 'Аутфитът не е намерен.'}</Text>
      </SafeAreaView>
    );
  }
  const current = outfit;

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

  const tags = [
    current.occasion ? (OCCASION_LABELS[current.occasion as Occasion] ?? current.occasion) : null,
    ...current.season.map((s) => SEASON_LABELS[s as Season] ?? s),
  ].filter((t): t is string => !!t);

  // Дрехите в реда на канваса (отгоре надолу по z е по-малко полезно — ползваме реда на добавяне).
  const ordered = current.placements
    .map((p) => items.find((i) => i.id === p.item_id))
    .filter((i): i is ItemRow => !!i);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScreenHeader title={current.name || 'Аутфит'} />
      <ScrollView contentContainerStyle={styles.content}>
        <OutfitCanvas placements={current.placements} images={images} />

        {tags.length > 0 ? <Text style={styles.tags}>{tags.join(' · ')}</Text> : null}

        {todayWear ? (
          <View style={styles.worn}>
            <Text style={styles.wornText}>✓ Отбелязан като носен днес</Text>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={() =>
                run(async () => {
                  await deleteWear(todayWear.id);
                  setTodayWear(null);
                })
              }
            >
              <Text style={styles.undo}>Отмени</Text>
            </Pressable>
          </View>
        ) : (
          <Button
            label="Нося това днес"
            loading={busy}
            onPress={() =>
              run(async () => {
                setTodayWear(
                  await logWear({
                    outfitId: current.id,
                    itemIds: current.placements.map((p) => p.item_id),
                  }),
                );
              })
            }
          />
        )}

        <Text style={styles.section}>Дрехи ({ordered.length})</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
        >
          {ordered.map((it) => (
            <Pressable
              key={it.id}
              onPress={() => router.push(`/item/${it.id}`)}
              style={styles.cell}
            >
              <ItemImage uri={images.get(it.id)} style={styles.cellImage} padding={6} />
              <Text style={styles.cellName} numberOfLines={1}>
                {it.name}
              </Text>
              {it.archived ? <Text style={styles.archived}>в архива</Text> : null}
            </Pressable>
          ))}
        </ScrollView>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.actions}>
          <Button
            label="Редактирай"
            variant="secondary"
            onPress={() => router.push(`/builder?outfit=${current.id}`)}
          />
          <Button
            label="Изтрий аутфита"
            variant="secondary"
            onPress={async () => {
              const ok = await confirmAction(
                'Изтриване',
                'Аутфитът ще бъде изтрит. Дрехите остават в гардероба, историята на носене също.',
                'Изтрий',
              );
              if (ok)
                await run(async () => {
                  await deleteOutfit(current);
                  if (router.canGoBack()) router.back();
                  else router.replace('/outfits');
                });
            }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  tags: { fontSize: fontSize.sm, color: colors.textMuted, textAlign: 'center' },
  worn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    height: 48,
  },
  wornText: { color: colors.success, fontSize: fontSize.md, fontWeight: fontWeight.medium },
  undo: { color: colors.textMuted, fontSize: fontSize.sm, textDecorationLine: 'underline' },
  section: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text },
  row: { gap: spacing.sm },
  cell: { width: 92, gap: spacing.xs },
  cellImage: { width: 92, height: 92 },
  cellName: { fontSize: fontSize.xs, color: colors.text },
  archived: { fontSize: fontSize.xxs, color: colors.warning },
  actions: { gap: spacing.sm, marginTop: spacing.md },
  error: { color: colors.danger, fontSize: fontSize.sm },
  muted: { padding: spacing.lg, color: colors.textMuted, fontSize: fontSize.sm },
});
