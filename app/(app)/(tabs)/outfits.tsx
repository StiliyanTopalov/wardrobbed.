import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/EmptyState';
import { OutfitCanvas } from '@/components/OutfitCanvas';
import type { ItemRow } from '@/lib/itemDraft';
import { getItemsByIds } from '@/lib/items';
import { listOutfits, type Outfit } from '@/lib/outfits';
import { signedUrls } from '@/lib/storage';
import { OCCASION_LABELS, type Occasion } from '@/lib/taxonomy';
import { useItemImages } from '@/lib/useItemImages';
import { colors, fontSize, fontWeight, layout, radius, spacing } from '@/theme';

export default function OutfitsScreen() {
  const { width } = useWindowDimensions();
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [covers, setCovers] = useState<Map<string, string>>(new Map());
  // Само за аутфити без cover (напр. записани от Android): рисуваме колажа на живо.
  const [fallbackItems, setFallbackItems] = useState<ItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      listOutfits()
        .then(async (list) => {
          const paths = list.flatMap((o) => (o.cover_image_path ? [o.cover_image_path] : []));
          const noCover = list.filter((o) => !o.cover_image_path);
          const [urls, rows] = await Promise.all([
            signedUrls('outfit-covers', paths),
            getItemsByIds([...new Set(noCover.flatMap((o) => o.placements.map((p) => p.item_id)))]),
          ]);
          if (!alive) return;
          setOutfits(list);
          setCovers(urls);
          setFallbackItems(rows);
          setError(null);
        })
        .catch((e: Error) => alive && setError(e.message))
        .finally(() => alive && setLoading(false));
      return () => {
        alive = false;
      };
    }, []),
  );

  const fallbackImages = useItemImages(fallbackItems);
  const column = Math.min(width, layout.maxContentWidth);
  const cardWidth = (column - spacing.lg * 2 - spacing.md) / 2;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Аутфити</Text>
        <Text style={styles.subtitle}>
          {outfits.length > 0 ? `${outfits.length} запазени` : 'Запазени комбинации'}
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: spacing.xxl }} color={colors.text} />
      ) : error ? (
        <View style={styles.pad}>
          <EmptyState text={`Грешка при зареждане: ${error}`} />
        </View>
      ) : outfits.length === 0 ? (
        <View style={styles.pad}>
          <EmptyState text="Още нямаш аутфити. Натисни „+“, за да сглобиш първия." />
        </View>
      ) : (
        <FlatList
          data={outfits}
          keyExtractor={(o) => o.id}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.grid}
          renderItem={({ item: o }) => {
            const cover = o.cover_image_path ? covers.get(o.cover_image_path) : undefined;
            return (
              <Pressable
                style={{ width: cardWidth, gap: spacing.xs }}
                onPress={() => router.push(`/outfit/${o.id}`)}
              >
                {cover ? (
                  <Image
                    source={{ uri: cover }}
                    style={[styles.cover, { width: cardWidth }]}
                    contentFit="cover"
                    transition={150}
                  />
                ) : (
                  <OutfitCanvas
                    placements={o.placements}
                    images={fallbackImages}
                    width={cardWidth}
                  />
                )}
                <Text style={styles.name} numberOfLines={1}>
                  {o.name}
                </Text>
                {o.occasion ? (
                  <Text style={styles.meta} numberOfLines={1}>
                    {OCCASION_LABELS[o.occasion as Occasion] ?? o.occasion}
                  </Text>
                ) : null}
              </Pressable>
            );
          }}
        />
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Нов аутфит"
        style={styles.fab}
        onPress={() => router.push('/builder')}
      >
        <Ionicons name="add" size={30} color={colors.textInverse} />
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: spacing.xl, paddingTop: spacing.xl, gap: spacing.xs },
  title: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, color: colors.text },
  subtitle: { fontSize: fontSize.sm, color: colors.textMuted },
  pad: { padding: spacing.xl },
  grid: { padding: spacing.lg, paddingBottom: 120, gap: spacing.lg },
  gridRow: { gap: spacing.md },
  cover: {
    aspectRatio: layout.canvasAspect,
    borderRadius: radius.lg,
    backgroundColor: colors.itemCard,
  },
  name: { fontSize: fontSize.sm, fontWeight: fontWeight.medium, color: colors.text },
  meta: { fontSize: fontSize.xs, color: colors.textMuted },
  fab: {
    position: 'absolute',
    right: spacing.xl,
    bottom: spacing.xl,
    width: 60,
    height: 60,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.text,
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
});
