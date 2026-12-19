import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { useAuth } from '@/lib/auth';
import { updateProfile, useProfile } from '@/lib/profile';
import { supabase } from '@/lib/supabase';
import { colors, fontSize, fontWeight, spacing } from '@/theme';

export default function ProfileScreen() {
  const { session } = useAuth();
  const { profile, loading, reload } = useProfile();
  const [form, setForm] = useState({
    display_name: '',
    size_top: '',
    size_bottom: '',
    size_shoes: '',
    height_cm: '',
    style_notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Попълваме формата, когато профилът се зареди/обнови.
  const [loadedFrom, setLoadedFrom] = useState<typeof profile>(null);
  if (profile && profile !== loadedFrom) {
    setLoadedFrom(profile);
    setForm({
      display_name: profile.display_name ?? '',
      size_top: profile.size_top ?? '',
      size_bottom: profile.size_bottom ?? '',
      size_shoes: profile.size_shoes ?? '',
      height_cm: profile.height_cm?.toString() ?? '',
      style_notes: profile.style_notes ?? '',
    });
  }

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const orNull = (s: string) => s.trim() || null;

  async function save() {
    if (!profile) return;
    const height = form.height_cm.trim() ? Number(form.height_cm) : null;
    if (height !== null && (!Number.isInteger(height) || height < 100 || height > 250)) {
      setMessage('Ръстът трябва да е цяло число между 100 и 250 см.');
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      await updateProfile(profile.id, {
        display_name: orNull(form.display_name),
        size_top: orNull(form.size_top)?.toUpperCase() ?? null,
        size_bottom: orNull(form.size_bottom)?.toUpperCase() ?? null,
        size_shoes: orNull(form.size_shoes),
        height_cm: height,
        style_notes: orNull(form.style_notes),
      });
      await reload();
      setMessage('Запазено. Новите дрехи ще ползват тези размери за „прилягане“.');
    } catch (e) {
      setMessage(`Грешка: ${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen title="Профил" subtitle={session?.user.email}>
      {loading ? (
        <ActivityIndicator color={colors.text} />
      ) : (
        <View style={styles.form}>
          <Text style={styles.section}>Обичайни размери</Text>
          <Text style={styles.help}>
            Ползват се за „прилягане“: дреха с 1 размер над твоя = свободна, 2+ = oversized.
          </Text>
          <View style={styles.row}>
            <View style={styles.flex}>
              <TextField
                label="Горнища"
                value={form.size_top}
                onChangeText={set('size_top')}
                placeholder="M"
                autoCapitalize="characters"
              />
            </View>
            <View style={styles.flex}>
              <TextField
                label="Долнища"
                value={form.size_bottom}
                onChangeText={set('size_bottom')}
                placeholder="32 или M"
                autoCapitalize="characters"
              />
            </View>
            <View style={styles.flex}>
              <TextField
                label="Обувки"
                value={form.size_shoes}
                onChangeText={set('size_shoes')}
                placeholder="43"
              />
            </View>
          </View>

          <Text style={styles.section}>За мен</Text>
          <TextField label="Име" value={form.display_name} onChangeText={set('display_name')} />
          <TextField
            label="Ръст (см)"
            value={form.height_cm}
            onChangeText={set('height_cm')}
            inputMode="numeric"
            keyboardType="number-pad"
          />
          <TextField
            label="Стилови бележки"
            value={form.style_notes}
            onChangeText={set('style_notes')}
            placeholder="напр. минималистично, неутрални цветове"
            multiline
            style={{ height: 80, paddingTop: spacing.sm }}
          />

          {message ? <Text style={styles.message}>{message}</Text> : null}
          <Button label="Запази профила" onPress={save} loading={saving} />
        </View>
      )}

      <EmptyState text="Статистика, wishlist и AI разход идват в следващите етапи." />
      <Button label="Изход" variant="secondary" onPress={() => supabase.auth.signOut()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
  section: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.text,
    marginTop: spacing.sm,
  },
  help: { fontSize: fontSize.xs, color: colors.textMuted },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  message: { fontSize: fontSize.sm, color: colors.textMuted },
});
