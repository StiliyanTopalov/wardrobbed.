import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { ItemForm } from '@/components/ItemForm';
import { ItemImage } from '@/components/ItemImage';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useAddQueue } from '@/features/add/AddQueue';
import { editField, type DraftField, type ItemDraft } from '@/lib/itemDraft';
import { colors, fontSize, spacing } from '@/theme';

/** Преглед и корекция на AI етикетите преди запис. */
export default function ReviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { entries, updateForm, save, discard, profile } = useAddQueue();
  const entry = entries.find((e) => e.id === id);
  const [saving, setSaving] = useState(false);

  if (!entry?.form) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScreenHeader title="Преглед" />
        <Text style={styles.missing}>Тази снимка вече не е в опашката.</Text>
      </SafeAreaView>
    );
  }
  const form = entry.form;

  function onEdit<K extends DraftField>(field: K, value: ItemDraft[K]) {
    updateForm(entry!.id, editField(form, field, value, profile));
  }

  function goNext() {
    const next = entries.find((e) => e.status === 'ready' && e.id !== id);
    if (next) router.replace(`/add/${next.id}`);
    else router.back();
  }

  async function onSave() {
    setSaving(true);
    try {
      await save(entry!.id);
      goNext();
    } catch {
      setSaving(false); // грешката е показана в опашката
      router.back();
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScreenHeader title="Преглед" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ItemImage uri={entry.cutoutUrl ?? entry.previewUrl} style={styles.image} padding={16} />
        {entry.tagWarning ? <Text style={styles.warning}>{entry.tagWarning}</Text> : null}
        <Text style={styles.legend}>
          Жълтите полета са AI предположения с ниска увереност — провери ги.
        </Text>
        <ItemForm state={form} onEdit={onEdit} />
      </ScrollView>
      <View style={styles.footer}>
        <View style={styles.flex}>
          <Button
            label="Откажи"
            variant="secondary"
            onPress={async () => {
              await discard(entry.id);
              goNext();
            }}
          />
        </View>
        <View style={styles.flex}>
          <Button label="Запази" onPress={onSave} loading={saving} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  image: { width: '100%', aspectRatio: 1 },
  warning: { fontSize: fontSize.sm, color: colors.warning },
  legend: { fontSize: fontSize.xs, color: colors.textMuted },
  missing: { padding: spacing.xl, color: colors.textMuted },
  footer: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  flex: { flex: 1 },
});
