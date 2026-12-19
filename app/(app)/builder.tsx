/**
 * Конструктор на аутфит. Параметри:
 *   ?outfit=<id>  редакция на съществуващ
 *   ?item=<id>    нов аутфит, започващ с тази дреха („Създай аутфит с това“)
 */
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { ItemImage } from '@/components/ItemImage';
import { OutfitCanvas } from '@/components/OutfitCanvas';
import { ScreenHeader } from '@/components/ScreenHeader';
import { TextField } from '@/components/TextField';
import { useAuth } from '@/lib/auth';
import { confirmAction } from '@/lib/confirm';
import type { ItemRow } from '@/lib/itemDraft';
import { renderCover } from '@/lib/images/renderCover';
import { getItemsByIds, listItems } from '@/lib/items';
import {
  addPlacement,
  defaultOutfitName,
  moveZ,
  removePlacement,
  samePlacements,
  updatePlacement,
  type Placement,
} from '@/lib/outfitCanvas';
import { getOutfit, saveOutfit, type Outfit } from '@/lib/outfits';
import {
  CATEGORIES,
  CATEGORY_LABELS,
  OCCASION_LABELS,
  OCCASIONS,
  SEASON_LABELS,
  SEASONS,
  type Category,
} from '@/lib/taxonomy';
import { useItemImages } from '@/lib/useItemImages';
import { colors, fontSize, fontWeight, layout, radius, spacing } from '@/theme';

const SCALE_STEP = 1.12;
const ROTATE_STEP = 15;

export default function BuilderScreen() {
  const params = useLocalSearchParams<{ outfit?: string; item?: string }>();
  const { session } = useAuth();
  const insets = useSafeAreaInsets();

  const [items, setItems] = useState<ItemRow[]>([]);
  const [existing, setExisting] = useState<Outfit | null>(null);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [initial, setInitial] = useState<Placement[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState({ w: 0, h: 0 });

  const [saveOpen, setSaveOpen] = useState(false);
  const [name, setName] = useState('');
  const [occasion, setOccasion] = useState<string | null>(null);
  const [season, setSeason] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([
      listItems({ archived: false }),
      params.outfit ? getOutfit(params.outfit) : Promise.resolve(null),
    ])
      .then(async ([active, outfit]) => {
        let all: ItemRow[] = active;
        if (outfit) {
          const missing = outfit.placements
            .map((p) => p.item_id)
            .filter((id) => !active.some((i) => i.id === id));
          all = [...active, ...(await getItemsByIds(missing))];
        }
        if (!alive) return;
        setItems(all);
        if (outfit) {
          setExisting(outfit);
          setPlacements(outfit.placements);
          setInitial(outfit.placements);
          setName(outfit.name);
          setOccasion(outfit.occasion);
          setSeason(outfit.season);
        } else if (params.item) {
          const start = all.find((i) => i.id === params.item);
          if (start) {
            setPlacements(addPlacement([], start.id, start.category as Category));
            setSelected(start.id);
          }
        }
      })
      .catch((e: Error) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [params.outfit, params.item]);

  const images = useItemImages(items);
  const onCanvas = useMemo(() => new Set(placements.map((p) => p.item_id)), [placements]);
  const pickerItems = useMemo(
    () => items.filter((i) => !i.archived && (!category || i.category === category)),
    [items, category],
  );
  const dirty = !samePlacements(placements, initial);

  const canvasWidth = Math.max(
    0,
    Math.min(stage.w - spacing.lg * 2, (stage.h - spacing.sm * 2) * layout.canvasAspect),
  );

  function toggleItem(item: ItemRow) {
    if (onCanvas.has(item.id)) {
      setPlacements((ps) => removePlacement(ps, item.id));
      if (selected === item.id) setSelected(null);
    } else {
      setPlacements((ps) => addPlacement(ps, item.id, item.category as Category));
      setSelected(item.id);
    }
  }

  function adjust(fn: (ps: Placement[], id: string) => Placement[]) {
    if (selected) setPlacements((ps) => fn(ps, selected));
  }

  async function goBack() {
    if (dirty) {
      const ok = await confirmAction('Незапазени промени', 'Да излезеш ли без запазване?', 'Излез');
      if (!ok) return;
    }
    if (router.canGoBack()) router.back();
    else router.replace('/outfits');
  }

  async function save() {
    if (!session) return;
    setSaving(true);
    setError(null);
    try {
      // Cover-ът е „хубаво да има“ — ако не се получи, пак записваме аутфита.
      const cover = await renderCover(placements, images).catch(() => null);
      const id = await saveOutfit({
        id: existing?.id ?? null,
        userId: session.user.id,
        name: name.trim() || defaultOutfitName(),
        occasion,
        season,
        placements,
        cover,
        previousCoverPath: existing?.cover_image_path ?? null,
      });
      setSaveOpen(false);
      setInitial(placements); // за да не пита „незапазени промени“
      if (existing) router.back();
      else router.replace(`/outfit/${id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScreenHeader title="" />
        <ActivityIndicator style={{ marginTop: spacing.xxl }} color={colors.text} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScreenHeader
        title={existing ? 'Редакция' : 'Нов аутфит'}
        onBack={() => void goBack()}
        right={
          <Pressable
            accessibilityRole="button"
            disabled={placements.length === 0}
            onPress={() => setSaveOpen(true)}
            hitSlop={8}
          >
            <Text style={[styles.saveLink, placements.length === 0 && styles.disabled]}>
              Запази
            </Text>
          </Pressable>
        }
      />

      <View
        style={styles.stage}
        onLayout={(e) =>
          setStage({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })
        }
      >
        {canvasWidth > 0 ? (
          <OutfitCanvas
            editable
            width={canvasWidth}
            placements={placements}
            images={images}
            selectedId={selected}
            onSelect={setSelected}
            onChange={(update) => setPlacements(update)}
          />
        ) : null}
        {placements.length === 0 ? (
          <Text style={styles.hint} pointerEvents="none">
            Докосни дреха отдолу, за да я добавиш.
          </Text>
        ) : null}
      </View>

      <View style={styles.toolbar}>
        {selected ? (
          <>
            <Tool
              icon="arrow-down"
              label="Назад"
              onPress={() => adjust((ps, id) => moveZ(ps, id, -1))}
            />
            <Tool
              icon="arrow-up"
              label="Напред"
              onPress={() => adjust((ps, id) => moveZ(ps, id, 1))}
            />
            <Tool
              icon="remove"
              label="По-малко"
              onPress={() =>
                adjust((ps, id) => updatePlacement(ps, id, { scale: scaleOf(ps, id) / SCALE_STEP }))
              }
            />
            <Tool
              icon="add"
              label="По-голямо"
              onPress={() =>
                adjust((ps, id) => updatePlacement(ps, id, { scale: scaleOf(ps, id) * SCALE_STEP }))
              }
            />
            <Tool
              icon="return-up-back"
              label="Завърти"
              onPress={() =>
                adjust((ps, id) =>
                  updatePlacement(ps, id, { rotation: rotationOf(ps, id) - ROTATE_STEP }),
                )
              }
            />
            <Tool
              icon="return-up-forward"
              label="Завърти"
              onPress={() =>
                adjust((ps, id) =>
                  updatePlacement(ps, id, { rotation: rotationOf(ps, id) + ROTATE_STEP }),
                )
              }
            />
            <Tool
              icon="trash-outline"
              label="Махни"
              onPress={() => {
                adjust(removePlacement);
                setSelected(null);
              }}
            />
          </>
        ) : (
          <Text style={styles.toolbarHint}>
            {placements.length === 0
              ? 'Влачи с пръст, щипни с два пръста за размер, завърти с два пръста.'
              : 'Докосни дреха в канваса, за да я избереш.'}
          </Text>
        )}
      </View>

      <View style={[styles.picker, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          <Chip label="Всички" selected={!category} onPress={() => setCategory(null)} />
          {CATEGORIES.map((c) => (
            <Chip
              key={c}
              label={CATEGORY_LABELS[c]}
              selected={category === c}
              onPress={() => setCategory(category === c ? null : c)}
            />
          ))}
        </ScrollView>
        {pickerItems.length === 0 ? (
          <Text style={styles.empty}>
            {error && !saveOpen
              ? `Грешка при зареждане: ${error}`
              : items.length === 0
                ? 'Първо добави дрехи в Гардероба.'
                : 'Няма дрехи в тази категория.'}
          </Text>
        ) : (
          <FlatList
            horizontal
            data={pickerItems}
            keyExtractor={(i) => i.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.thumbs}
            renderItem={({ item }) => {
              const active = onCanvas.has(item.id);
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${active ? 'Махни' : 'Добави'} ${item.name}`}
                  onPress={() => toggleItem(item)}
                  style={[styles.thumb, active && styles.thumbActive]}
                >
                  <ItemImage uri={images.get(item.id)} style={styles.thumbImage} padding={4} />
                  {active ? (
                    <View style={styles.check}>
                      <Ionicons name="checkmark" size={12} color={colors.textInverse} />
                    </View>
                  ) : null}
                </Pressable>
              );
            }}
          />
        )}
      </View>

      <Modal
        visible={saveOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setSaveOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setSaveOpen(false)}>
          <Pressable
            style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}
            onPress={() => undefined}
          >
            <Text style={styles.sheetTitle}>Запази аутфита</Text>
            <TextField
              label="Име"
              value={name}
              onChangeText={setName}
              placeholder={defaultOutfitName()}
              maxLength={60}
            />
            <Text style={styles.label}>Повод</Text>
            <View style={styles.wrap}>
              {OCCASIONS.map((o) => (
                <Chip
                  key={o}
                  label={OCCASION_LABELS[o]}
                  selected={occasion === o}
                  onPress={() => setOccasion(occasion === o ? null : o)}
                />
              ))}
            </View>
            <Text style={styles.label}>Сезон</Text>
            <View style={styles.wrap}>
              {SEASONS.map((s) => (
                <Chip
                  key={s}
                  label={SEASON_LABELS[s]}
                  selected={season.includes(s)}
                  onPress={() =>
                    setSeason(season.includes(s) ? season.filter((x) => x !== s) : [...season, s])
                  }
                />
              ))}
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Button label="Запази" loading={saving} onPress={() => void save()} />
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const scaleOf = (ps: Placement[], id: string) => ps.find((p) => p.item_id === id)?.scale ?? 1;
const rotationOf = (ps: Placement[], id: string) => ps.find((p) => p.item_id === id)?.rotation ?? 0;

function Tool(props: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      style={({ pressed }) => [styles.tool, pressed && { opacity: 0.5 }]}
    >
      <Ionicons name={props.icon} size={20} color={colors.text} />
      <Text style={styles.toolLabel} numberOfLines={1}>
        {props.label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  saveLink: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text },
  disabled: { opacity: 0.35 },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.sm },
  hint: {
    position: 'absolute',
    color: colors.textMuted,
    fontSize: fontSize.sm,
    textAlign: 'center',
    paddingHorizontal: spacing.xxl,
  },
  toolbar: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: spacing.sm,
  },
  toolbarHint: {
    flex: 1,
    textAlign: 'center',
    color: colors.textMuted,
    fontSize: fontSize.xs,
    paddingHorizontal: spacing.lg,
  },
  tool: { alignItems: 'center', gap: spacing.xxs, minWidth: 44, paddingVertical: spacing.xs },
  toolLabel: { fontSize: fontSize.xxs, color: colors.textMuted },
  picker: {
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  chips: { gap: spacing.xs, paddingHorizontal: spacing.lg },
  thumbs: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  thumb: { borderRadius: radius.md, borderWidth: 2, borderColor: 'transparent' },
  thumbActive: { borderColor: colors.primary },
  thumbImage: { width: 68, height: 68, borderRadius: radius.sm },
  check: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 18,
    height: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    paddingHorizontal: spacing.lg,
    height: 72,
    textAlignVertical: 'center',
  },
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
  },
  sheetTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, color: colors.text },
  label: { fontSize: fontSize.sm, color: colors.textMuted },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  error: { color: colors.danger, fontSize: fontSize.sm },
});
