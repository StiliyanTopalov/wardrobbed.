import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';

import { colors, fontSize, layout } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Днес', icon: 'sunny-outline' },
  { name: 'wardrobe', title: 'Гардероб', icon: 'shirt-outline' },
  { name: 'inspo', title: 'Inspo', icon: 'sparkles-outline' },
  { name: 'outfits', title: 'Аутфити', icon: 'layers-outline' },
  { name: 'profile', title: 'Профил', icon: 'person-outline' },
];

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          minHeight: layout.tabBarHeight,
        },
        tabBarLabelStyle: { fontSize: fontSize.xs },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color, size }) => (
              <Ionicons
                name={t.icon}
                color={typeof color === 'string' ? color : colors.text}
                size={size}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
