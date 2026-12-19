import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/lib/auth';
import { colors, layout } from '@/theme';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.outer}>
      <SafeAreaProvider>
        <AuthProvider>
          {/* В desktop браузър: центрирана колона макс. 480px. На телефон — цял екран. */}
          <View style={styles.column}>
            <Stack screenOptions={{ headerShown: false }} />
          </View>
          <StatusBar style="dark" />
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: colors.itemCard },
  column: {
    flex: 1,
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
});
