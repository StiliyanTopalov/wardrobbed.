import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, fontWeight, radius, spacing } from '@/theme';

type Props = {
  label: string;
  selected?: boolean;
  /** Маркира AI поле с ниско доверие. */
  warn?: boolean;
  swatch?: string;
  onPress?: () => void;
};

export function Chip({ label, selected, warn, swatch, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.selected,
        warn && !selected && styles.warn,
        pressed && { opacity: 0.7 },
      ]}
    >
      {swatch ? <View style={[styles.swatch, { backgroundColor: swatch }]} /> : null}
      <Text style={[styles.label, selected && styles.selectedLabel]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    height: 34,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  warn: { backgroundColor: colors.lowConfidence, borderColor: colors.warning },
  label: { fontSize: fontSize.sm, color: colors.text, fontWeight: fontWeight.medium },
  selectedLabel: { color: colors.textInverse },
  swatch: {
    width: 14,
    height: 14,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
});
