import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Chip } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { ItemImage } from '@/components/ItemImage';
import { OptionSheet } from '@/components/OptionSheet';
import { useAddQueue } from '@/features/add/AddQueue';
import { pickPhotos } from '@/features/add/pickPhotos';
import { listItems, type ItemWithStats } from '@/lib/items';
import { signedUrls } from '@/lib/storage';
import {
  CATEGORIES,
  CATEGORY_LABELS,
  COLOR_INFO,
  COLORS,
  FIT_LABELS,
  FITS,
  SEASON_LABELS,
  SEASONS,
  SILHOUETTE_LABELS,
  SILHOUETTES,
} from '@/lib/taxonomy';
import {
  activeFilterCount,
  applyWardrobeFilter,
  EMPTY_FILTER,
  type SortKey,
  type WardrobeFilter,
} from '@/lib/wardrobeFilter';
import { colors, fontSize, fontWeight, layout, radius, spacing } from '@/theme';

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'newest', label: 'Нови' },
  { key: 'most_worn', label: 'Най-носени' },
  { key: 'least_worn', label: 'Неносени' },
];

type FilterSheet = 'colors' | 'seasons' | 'silhouettes' | 'fits' | null;

export default function WardrobeScreen() {
  const { addFiles, entries } = useAddQueue();
  const [items, setItems] = useState<ItemWithStats[]>([]);
  const [urls, setUrls] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [archived, setArchived] = useState(false);
  const [filter, setFilter] = useState<WardrobeFilter>(EMPTY_FILTER);
  const [sheet, setSheet] = useState<FilterSheet>(null);
  const [addMenu, setAddMenu] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await listItems({ archived });
      setItems(data);
      const paths = data.map((i) => i.image_path).filter((p): p is string => !!p);
      setUrls(paths.length ? await signedUrls('items', paths) : new Map());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [archived]);

  // Презареждане при всяко връщане към таба (след добавяне/редакция).
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const visible = useMemo(() => applyWardrobeFilter(items, filter), [items, filter]);
  const set = <K extends keyof WardrobeFilter>(k: K, v: WardrobeFilter[K]) =>
    setFilter((f) => ({ ...f, [k]: v }));
  const inQueue = entries.filter((e) => e.status !== 'saved').length;

  async function add(source: 'camera' | 'library') {
    setAddMenu(false);
    const files = await pickPhotos(source);
    if (files.length === 0) return;
    addFiles(files);
    router.push('/add');
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>{archived ? 'Архив' : 'Гардероб'}</Text>
        <Text style={styles.count}>
          {visible.length} {visible.length === 1 ? 'дреха' : 'дрехи'}
        </Text>
      </View>

      <View style={styles.searchRow}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={filter.query}
          onChangeText={(t) => set('query', t)}
          placeholder="Търси по име, марка, цвят…"
          placeholderTextColor={colors.textMuted}
          style={styles.search}
        />
      </View>

      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          <Chip
            label="Всички"
            selected={filter.category === null}
            onPress={() => set('category', null)}
          />
          {CATEGORIES.map((c) => (
            <Chip
              key={c}
              label={CATEGORY_LABELS[c]}
              selected={filter.category === c}
              onPress={() => set('category', filter.category === c ? null : c)}
            />
          ))}
        </ScrollView>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {SORTS.map((s) => (
            <Chip
              key={s.key}
              label={s.label}
              selected={filter.sort === s.key}
              onPress={() => set('sort', s.key)}
            />
          ))}
          <View style={styles.divider} />
          <Chip
            label={`Цвят${filter.colors.length ? ` · ${filter.colors.length}` : ''}`}
            selected={filter.colors.length > 0}
            onPress={() => setSheet('colors')}
          />
          <Chip
            label={`Сезон${filter.seasons.length ? ` · ${filter.seasons.length}` : ''}`}
            selected={filter.seasons.length > 0}
            onPress={() => setSheet('seasons')}
          />
          <Chip
            label={`Кройка${filter.silhouettes.length ? ` · ${filter.silhouettes.length}` : ''}`}
            selected={filter.silhouettes.length > 0}
            onPress={() => setSheet('silhouettes')}
          />
          <Chip
            label={`Прилягане${filter.fits.length ? ` · ${filter.fits.length}` : ''}`}
            selected={filter.fits.length > 0}
            onPress={() => setSheet('fits')}
          />
          {activeFilterCount(filter) > 0 ? (
            <Chip
              label="Изчисти"
              onPress={() =>
                setFilter({ ...EMPTY_FILTER, sort: filter.sort, category: filter.category })
              }
            />
          ) : null}
          <Chip
            label={archived ? 'Към гардероба' : 'Архив'}
            onPress={() => {
              setLoading(true);
              setArchived((a) => !a);
            }}
          />
        </ScrollView>
      </View>

      {inQueue > 0 ? (
        <Pressable style={styles.queueBanner} onPress={() => router.push('/add')}>
          <Text style={styles.queueText}>
            {inQueue} {inQueue === 1 ? 'снимка се обработва' : 'снимки се обработват'} — виж
          </Text>
        </Pressable>
      ) : null}

      {loading ? (
        <ActivityIndicator style={{ marginTop: spacing.xxl }} color={colors.text} />
      ) : error ? (
        <View style={styles.pad}>
          <EmptyState text={`Грешка при зареждане: ${error}`} />
        </View>
      ) : visible.length === 0 ? (
        <View style={styles.pad}>
          <EmptyState
            text={
              items.length === 0
                ? archived
                  ? 'Архивът е празен.'
                  : 'Гардеробът е празен. Натисни „+“, за да добавиш първата дреха.'
                : 'Няма дрехи по тези филтри.'
            }
          />
        </View>
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(i) => i.id}
          numColumns={3}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.grid}
          renderItem={({ item }) => (
            <Pressable style={styles.cell} onPress={() => router.push(`/item/${item.id}`)}>
              <ItemImage
                uri={item.image_path ? urls.get(item.image_path) : null}
                style={styles.cellImage}
              />
              <Text style={styles.cellName} numberOfLines={1}>
                {item.name || CATEGORY_LABELS[item.category as keyof typeof CATEGORY_LABELS]}
              </Text>
            </Pressable>
          )}
        />
      )}

      {!archived ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Добави дреха"
          style={styles.fab}
          onPress={() => setAddMenu(true)}
        >
          <Ionicons name="add" size={30} color={colors.textInverse} />
        </Pressable>
      ) : null}

      <Modal
        visible={addMenu}
        transparent
        animationType="fade"
        onRequestClose={() => setAddMenu(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setAddMenu(false)}>
          <View style={styles.menu}>
            <Text style={styles.menuTitle}>Добави дреха</Text>
            <MenuItem icon="camera-outline" label="Снимай дреха" onPress={() => add('camera')} />
            <MenuItem
              icon="images-outline"
              label="От галерията (няколко наведнъж)"
              onPress={() => add('library')}
            />
            <MenuItem icon="pricetag-outline" label="Снимай етикет — скоро (Етап 5)" disabled />
          </View>
        </Pressable>
      </Modal>

      <OptionSheet
        visible={sheet === 'colors'}
        title="Цвят"
        multi
        options={COLORS.map((c) => ({
          value: c,
          label: COLOR_INFO[c].label,
          swatch: COLOR_INFO[c].hex,
        }))}
        selected={filter.colors}
        onChange={(v) => set('colors', v)}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === 'seasons'}
        title="Сезон"
        multi
        options={SEASONS.map((s) => ({ value: s, label: SEASON_LABELS[s] }))}
        selected={filter.seasons}
        onChange={(v) => set('seasons', v)}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === 'silhouettes'}
        title="Кройка"
        multi
        options={SILHOUETTES.map((s) => ({ value: s, label: SILHOUETTE_LABELS[s] }))}
        selected={filter.silhouettes}
        onChange={(v) => set('silhouettes', v)}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === 'fits'}
        title="Прилягане"
        multi
        options={FITS.map((f) => ({ value: f, label: FIT_LABELS[f] }))}
        selected={filter.fits}
        onChange={(v) => set('fits', v)}
        onClose={() => setSheet(null)}
      />
    </SafeAreaView>
  );
}

function MenuItem(props: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress?: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      disabled={props.disabled}
      onPress={props.onPress}
      style={({ pressed }) => [
        styles.menuItem,
        pressed && { opacity: 0.6 },
        props.disabled && { opacity: 0.4 },
      ]}
    >
      <Ionicons name={props.icon} size={22} color={colors.text} />
      <Text style={styles.menuLabel}>{props.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
  },
  title: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, color: colors.text },
  count: { fontSize: fontSize.sm, color: colors.textMuted },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.xl,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  search: { flex: 1, fontSize: fontSize.md, color: colors.text, height: '100%' },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.xl, paddingTop: spacing.sm },
  divider: { width: 1, backgroundColor: colors.border, marginHorizontal: spacing.xs },
  queueBanner: {
    marginHorizontal: spacing.xl,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.lowConfidence,
  },
  queueText: { fontSize: fontSize.sm, color: colors.text },
  pad: { padding: spacing.xl },
  grid: { padding: spacing.lg, paddingBottom: 96, gap: spacing.md },
  gridRow: { gap: spacing.md },
  cell: { flex: 1 / 3, gap: spacing.xs },
  cellImage: { width: '100%', aspectRatio: 3 / 4 },
  cellName: { fontSize: fontSize.xs, color: colors.textMuted },
  fab: {
    position: 'absolute',
    right: spacing.xl,
    bottom: spacing.xl,
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  menu: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.xl,
    paddingBottom: spacing.xxl,
    gap: spacing.xs,
  },
  menuTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  menuLabel: { fontSize: fontSize.md, color: colors.text },
});
