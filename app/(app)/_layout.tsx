import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { AddQueueProvider } from '@/features/add/AddQueue';
import { useAuth } from '@/lib/auth';
import { colors } from '@/theme';

/** Всичко в (app) изисква вход. */
export default function AppLayout() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.text} />
      </View>
    );
  }
  if (!session) return <Redirect href="/login" />;

  return (
    <AddQueueProvider>
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
      />
    </AddQueueProvider>
  );
}
