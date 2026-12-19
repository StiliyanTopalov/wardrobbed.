import { StyleSheet, Text } from 'react-native';

import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { colors, fontSize } from '@/theme';

export default function ProfileScreen() {
  const { session } = useAuth();

  return (
    <Screen title="Профил" subtitle="Размери, статистика, wishlist, настройки">
      <Text style={styles.email}>{session?.user.email}</Text>
      <EmptyState text="Профил и статистика идват в следващите етапи." />
      <Button label="Изход" variant="secondary" onPress={() => supabase.auth.signOut()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  email: { fontSize: fontSize.sm, color: colors.textMuted },
});
