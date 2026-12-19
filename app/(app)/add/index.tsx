import { router } from 'expo-router';
import { useEffect } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { ItemImage } from '@/components/ItemImage';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useAddQueue, type QueueEntry } from '@/features/add/AddQueue';
import { pickPhotos } from '@/features/add/pickPhotos';
import { colors, fontSize, fontWeight, radius, spacing } from '@/theme';

const STATUS_TEXT: Record<QueueEntry['status'], string> = {
  queued: 'Чака…',
  removing_bg: 'Махане на фона…',
  uploading: 'Качване…',
  tagging: 'AI етикетиране…',
  ready: 'Готово за преглед',
  saving: 'Записване…',
  saved: 'Записано ✓',
  error: 'Грешка',
};

export default function AddQueueScreen() {
  const { entries, addFiles, retry, discard, clearFinished } = useAddQueue();
  const pending = entries.filter((e) => e.status !== 'saved');
  const savedCount = entries.length - pending.length;
  const firstReady = entries.find((e) => e.status === 'ready');

  // Всичко записано → обратно в гардероба.
  useEffect(() => {
    if (entries.length > 0 && pending.length === 0) {
      clearFinished();
      router.replace('/wardrobe');
    }
  }, [entries.length, pending.length, clearFinished]);

  async function addMore(source: 'camera' | 'library') {
    addFiles(await pickPhotos(source));
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScreenHeader title="Добавяне на дрехи" />
      <FlatList
        data={entries}
        keyExtractor={(e) => e.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <Text style={styles.summary}>
            {entries.length === 0
              ? 'Избери снимки, за да започнеш.'
              : `${savedCount} от ${entries.length} записани. Първото махане на фон сваля модела (~80 MB) — следващите са по-бързи.`}
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable
            disabled={item.status !== 'ready'}
            onPress={() => router.push(`/add/${item.id}`)}
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
          >
            <ItemImage uri={item.cutoutUrl ?? item.previewUrl} style={styles.thumb} padding={4} />
            <View style={styles.rowText}>
              <Text style={styles.name} numberOfLines={1}>
                {item.form?.draft.name || 'Нова дреха'}
              </Text>
              <Text
                style={[
                  styles.status,
                  item.status === 'error' && { color: colors.danger },
                  item.status === 'ready' && { color: colors.success },
                ]}
              >
                {STATUS_TEXT[item.status]}
                {item.progress !== undefined ? ` ${Math.round(item.progress * 100)}%` : ''}
              </Text>
              {item.error ? <Text style={styles.error}>{item.error}</Text> : null}
              {item.tagWarning && item.status === 'ready' ? (
                <Text style={styles.warning} numberOfLines={2}>
                  {item.tagWarning}
                </Text>
              ) : null}
              {item.status === 'error' ? (
                <View style={styles.inlineActions}>
                  <Text style={styles.link} onPress={() => retry(item.id)}>
                    Опитай пак
                  </Text>
                  <Text style={styles.link} onPress={() => discard(item.id)}>
                    Махни
                  </Text>
                </View>
              ) : null}
            </View>
          </Pressable>
        )}
      />
      <View style={styles.footer}>
        {firstReady ? (
          <Button
            label="Прегледай следващата"
            onPress={() => router.push(`/add/${firstReady.id}`)}
          />
        ) : null}
        <View style={styles.footerRow}>
          <View style={styles.flex}>
            <Button label="Снимай" variant="secondary" onPress={() => addMore('camera')} />
          </View>
          <View style={styles.flex}>
            <Button label="От галерията" variant="secondary" onPress={() => addMore('library')} />
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.lg, gap: spacing.md },
  summary: { fontSize: fontSize.sm, color: colors.textMuted, marginBottom: spacing.sm },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
  },
  thumb: { width: 72, height: 88 },
  rowText: { flex: 1, justifyContent: 'center', gap: spacing.xxs },
  name: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text },
  status: { fontSize: fontSize.sm, color: colors.textMuted },
  error: { fontSize: fontSize.xs, color: colors.danger },
  warning: { fontSize: fontSize.xs, color: colors.warning },
  inlineActions: { flexDirection: 'row', gap: spacing.lg, marginTop: spacing.xs },
  link: { fontSize: fontSize.sm, color: colors.text, textDecorationLine: 'underline' },
  footer: {
    padding: spacing.lg,
    gap: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  footerRow: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
});
