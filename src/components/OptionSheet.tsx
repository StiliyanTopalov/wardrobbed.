import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fontSize, fontWeight, layout, radius, spacing } from '@/theme';

import { Button } from './Button';
import { Chip } from './Chip';

export type Option<T extends string | number> = { value: T; label: string; swatch?: string };

type Props<T extends string | number> = {
  visible: boolean;
  title: string;
  options: readonly Option<T>[];
  selected: readonly T[];
  multi?: boolean;
  maxSelected?: number;
  /** Позволява изчистване (стойност null) при единичен избор. */
  allowClear?: boolean;
  onChange: (values: T[]) => void;
  onClose: () => void;
};

/** Долен лист за избор от чипове (единичен или множествен). */
export function OptionSheet<T extends string | number>(props: Props<T>) {
  const insets = useSafeAreaInsets();
  const { options, selected, multi, maxSelected } = props;

  function toggle(value: T) {
    if (!multi) {
      props.onChange(selected.includes(value) && props.allowClear ? [] : [value]);
      props.onClose();
      return;
    }
    if (selected.includes(value)) props.onChange(selected.filter((v) => v !== value));
    else if (!maxSelected || selected.length < maxSelected) props.onChange([...selected, value]);
  }

  return (
    <Modal visible={props.visible} transparent animationType="slide" onRequestClose={props.onClose}>
      <Pressable style={styles.backdrop} onPress={props.onClose} accessibilityLabel="Затвори" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
        <View style={styles.header}>
          <Text style={styles.title}>{props.title}</Text>
          {multi && maxSelected ? (
            <Text style={styles.hint}>
              {selected.length}/{maxSelected}
            </Text>
          ) : null}
        </View>
        <ScrollView contentContainerStyle={styles.options}>
          {options.map((o) => (
            <Chip
              key={String(o.value)}
              label={o.label}
              swatch={o.swatch}
              selected={selected.includes(o.value)}
              onPress={() => toggle(o.value)}
            />
          ))}
        </ScrollView>
        <View style={styles.footer}>
          {props.allowClear && selected.length > 0 ? (
            <Button
              label="Изчисти"
              variant="secondary"
              onPress={() => {
                props.onChange([]);
                props.onClose();
              }}
            />
          ) : null}
          {multi ? <Button label="Готово" onPress={props.onClose} /> : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    position: 'absolute',
    bottom: 0,
    alignSelf: 'center',
    width: '100%',
    maxWidth: layout.maxContentWidth,
    maxHeight: '75%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.xl,
    gap: spacing.lg,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  title: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, color: colors.text },
  hint: { fontSize: fontSize.sm, color: colors.textMuted },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingBottom: spacing.sm },
  footer: { gap: spacing.sm },
});
