import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { fitApplies } from '@/lib/fit';
import { isLowConfidence, type DraftField, type DraftState, type ItemDraft } from '@/lib/itemDraft';
import {
  CATEGORIES,
  CATEGORY_LABELS,
  COLOR_INFO,
  COLORS,
  FIT_LABELS,
  FITS,
  FORMALITY_LABELS,
  LENGTH_LABELS,
  LENGTHS,
  PATTERN_LABELS,
  PATTERNS,
  RISE_LABELS,
  RISES,
  SEASON_LABELS,
  SEASONS,
  SILHOUETTE_LABELS,
  SILHOUETTES_BOTTOM,
  SILHOUETTES_DRESS,
  SILHOUETTES_TOP,
  SUBCATEGORIES,
  SUBCATEGORY_LABELS,
  type Category,
  type Formality,
  type Silhouette,
} from '@/lib/taxonomy';
import { colors, fontSize, fontWeight, radius, spacing } from '@/theme';

import { Chip } from './Chip';
import { OptionSheet, type Option } from './OptionSheet';

type Props = {
  state: DraftState;
  onEdit: <K extends DraftField>(field: K, value: ItemDraft[K]) => void;
};

type SheetKey =
  | 'category'
  | 'subcategory'
  | 'silhouette'
  | 'length'
  | 'rise'
  | 'fit'
  | 'pattern'
  | 'colors'
  | 'formality'
  | 'season';

function silhouettesFor(category: Category): readonly Silhouette[] {
  switch (category) {
    case 'bottom':
      return [...SILHOUETTES_BOTTOM, ...SILHOUETTES_DRESS]; // + поли
    case 'top':
    case 'outerwear':
      return SILHOUETTES_TOP;
    case 'dress':
      return SILHOUETTES_DRESS;
    default:
      return [];
  }
}

const opts = <T extends string>(values: readonly T[], labels: Record<T, string>): Option<T>[] =>
  values.map((v) => ({ value: v, label: labels[v] }));

const subLabel = (s: string) => SUBCATEGORY_LABELS[s] ?? s.replace(/_/g, ' ');

export function ItemForm({ state, onEdit }: Props) {
  const { draft, meta, userEdited } = state;
  const [sheet, setSheet] = useState<SheetKey | null>(null);
  const warn = (f: DraftField) => isLowConfidence(f, meta, userEdited);
  const close = () => setSheet(null);

  const silhouetteOptions = silhouettesFor(draft.category);
  const subOptions = [...SUBCATEGORIES[draft.category]];
  if (draft.subcategory && !subOptions.includes(draft.subcategory))
    subOptions.push(draft.subcategory);
  const showFit = fitApplies(draft.category);

  const pick = (key: SheetKey, label: string | null, field: DraftField, placeholder = 'Избери') => (
    <Chip label={label ?? placeholder} warn={warn(field)} onPress={() => setSheet(key)} />
  );

  return (
    <View style={styles.form}>
      <Field label="Име" warn={warn('name')}>
        <TextInput
          value={draft.name}
          onChangeText={(t) => onEdit('name', t)}
          placeholder="напр. Черно oversize сако"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, warn('name') && styles.inputWarn]}
        />
      </Field>

      <Row>
        <Field label="Категория">
          {pick('category', CATEGORY_LABELS[draft.category], 'category')}
        </Field>
        {subOptions.length > 0 ? (
          <Field label="Вид">
            {pick(
              'subcategory',
              draft.subcategory ? subLabel(draft.subcategory) : null,
              'subcategory',
            )}
          </Field>
        ) : null}
      </Row>

      <Row>
        {silhouetteOptions.length > 0 ? (
          <Field label="Кройка">
            {pick(
              'silhouette',
              draft.silhouette ? SILHOUETTE_LABELS[draft.silhouette] : null,
              'silhouette',
            )}
          </Field>
        ) : null}
        <Field label="Дължина">
          {pick('length', draft.length ? LENGTH_LABELS[draft.length] : null, 'length')}
        </Field>
        {draft.category === 'bottom' ? (
          <Field label="Талия">
            {pick('rise', draft.rise ? RISE_LABELS[draft.rise] : null, 'rise')}
          </Field>
        ) : null}
      </Row>

      {showFit ? (
        <Field
          label="Прилягане"
          hint={
            userEdited.includes('fit')
              ? 'поправено от теб'
              : meta.fit_source === 'size'
                ? 'изчислено от размера'
                : meta.fit_source === 'ai'
                  ? 'AI предположение — въведи размер или поправи'
                  : undefined
          }
        >
          {pick('fit', draft.fit ? FIT_LABELS[draft.fit] : null, 'fit')}
        </Field>
      ) : null}

      <Field label="Цветове" warn={warn('colors')}>
        <View style={styles.wrap}>
          {draft.colors.map((c) => (
            <Chip
              key={c}
              label={COLOR_INFO[c].label}
              swatch={COLOR_INFO[c].hex}
              warn={warn('colors')}
              onPress={() => setSheet('colors')}
            />
          ))}
          <Chip
            label={draft.colors.length ? 'Промени' : 'Избери'}
            onPress={() => setSheet('colors')}
          />
        </View>
      </Field>

      <Row>
        <Field label="Десен">
          {pick('pattern', draft.pattern ? PATTERN_LABELS[draft.pattern] : null, 'pattern')}
        </Field>
        <Field label="Официалност">
          {pick(
            'formality',
            draft.formality
              ? `${draft.formality} · ${FORMALITY_LABELS[draft.formality as Formality]}`
              : null,
            'formality',
          )}
        </Field>
      </Row>

      <Field label="Сезон" warn={warn('season')}>
        <View style={styles.wrap}>
          {draft.season.map((s) => (
            <Chip
              key={s}
              label={SEASON_LABELS[s]}
              warn={warn('season')}
              onPress={() => setSheet('season')}
            />
          ))}
          <Chip
            label={draft.season.length ? 'Промени' : 'Избери'}
            onPress={() => setSheet('season')}
          />
        </View>
      </Field>

      <Row>
        <TextValue label="Марка" value={draft.brand} onChange={(v) => onEdit('brand', v)} />
        <TextValue
          label="Размер"
          value={draft.size}
          onChange={(v) => onEdit('size', v)}
          placeholder="M / 32"
        />
      </Row>
      <Row>
        <TextValue
          label="Материя"
          value={draft.material}
          warn={warn('material')}
          onChange={(v) => onEdit('material', v)}
        />
        <PriceValue value={draft.price} onChange={(v) => onEdit('price', v)} />
      </Row>
      <TextValue
        label="Дата на покупка"
        value={draft.purchase_date}
        placeholder="ГГГГ-ММ-ДД"
        onChange={(v) =>
          onEdit(
            'purchase_date',
            v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : v ? draft.purchase_date : null,
          )
        }
      />
      <TextValue
        label="Бележки"
        value={draft.notes}
        multiline
        onChange={(v) => onEdit('notes', v)}
      />

      {/* Листове за избор */}
      <OptionSheet
        visible={sheet === 'category'}
        title="Категория"
        options={opts(CATEGORIES, CATEGORY_LABELS)}
        selected={[draft.category]}
        onChange={([v]) => v && onEdit('category', v)}
        onClose={close}
      />
      <OptionSheet
        visible={sheet === 'subcategory'}
        title="Вид"
        options={subOptions.map((s) => ({ value: s, label: subLabel(s) }))}
        selected={draft.subcategory ? [draft.subcategory] : []}
        allowClear
        onChange={([v]) => onEdit('subcategory', v ?? null)}
        onClose={close}
      />
      <OptionSheet
        visible={sheet === 'silhouette'}
        title="Кройка"
        options={opts(silhouetteOptions, SILHOUETTE_LABELS)}
        selected={draft.silhouette ? [draft.silhouette] : []}
        allowClear
        onChange={([v]) => onEdit('silhouette', v ?? null)}
        onClose={close}
      />
      <OptionSheet
        visible={sheet === 'length'}
        title="Дължина"
        options={opts(LENGTHS, LENGTH_LABELS)}
        selected={draft.length ? [draft.length] : []}
        allowClear
        onChange={([v]) => onEdit('length', v ?? null)}
        onClose={close}
      />
      <OptionSheet
        visible={sheet === 'rise'}
        title="Талия"
        options={opts(RISES, RISE_LABELS)}
        selected={draft.rise ? [draft.rise] : []}
        allowClear
        onChange={([v]) => onEdit('rise', v ?? null)}
        onClose={close}
      />
      <OptionSheet
        visible={sheet === 'fit'}
        title="Прилягане (спрямо твоето тяло)"
        options={opts(FITS, FIT_LABELS)}
        selected={draft.fit ? [draft.fit] : []}
        allowClear
        onChange={([v]) => onEdit('fit', v ?? null)}
        onClose={close}
      />
      <OptionSheet
        visible={sheet === 'pattern'}
        title="Десен"
        options={opts(PATTERNS, PATTERN_LABELS)}
        selected={draft.pattern ? [draft.pattern] : []}
        allowClear
        onChange={([v]) => onEdit('pattern', v ?? null)}
        onClose={close}
      />
      <OptionSheet
        visible={sheet === 'formality'}
        title="Официалност"
        options={([1, 2, 3, 4, 5] as const).map((n) => ({
          value: n,
          label: `${n} · ${FORMALITY_LABELS[n]}`,
        }))}
        selected={draft.formality ? [draft.formality] : []}
        allowClear
        onChange={([v]) => onEdit('formality', v ?? null)}
        onClose={close}
      />
      <OptionSheet
        visible={sheet === 'colors'}
        title="Цветове (първият е основен)"
        multi
        maxSelected={3}
        options={COLORS.map((c) => ({
          value: c,
          label: COLOR_INFO[c].label,
          swatch: COLOR_INFO[c].hex,
        }))}
        selected={draft.colors}
        onChange={(v) => onEdit('colors', v)}
        onClose={close}
      />
      <OptionSheet
        visible={sheet === 'season'}
        title="Сезон"
        multi
        options={opts(SEASONS, SEASON_LABELS)}
        selected={draft.season}
        onChange={(v) => onEdit('season', v)}
        onClose={close}
      />
    </View>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

function Field(props: { label: string; hint?: string; warn?: boolean; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {props.label}
        {props.warn ? <Text style={styles.warnText}> · провери</Text> : null}
      </Text>
      {props.children}
      {props.hint ? <Text style={styles.hint}>{props.hint}</Text> : null}
    </View>
  );
}

function TextValue(props: {
  label: string;
  value: string | null;
  onChange: (v: string | null) => void;
  placeholder?: string;
  multiline?: boolean;
  warn?: boolean;
}) {
  // Локално състояние → не губим междинен текст (напр. непълна дата).
  const [text, setText] = useState(props.value ?? '');
  const [prev, setPrev] = useState(props.value);
  if (props.value !== prev) {
    setPrev(props.value);
    setText(props.value ?? '');
  }
  return (
    <Field label={props.label} warn={props.warn}>
      <TextInput
        value={text}
        onChangeText={setText}
        onBlur={() => {
          const v = text.trim() || null;
          if (v !== props.value) props.onChange(v);
        }}
        placeholder={props.placeholder}
        placeholderTextColor={colors.textMuted}
        multiline={props.multiline}
        style={[styles.input, props.multiline && styles.multiline, props.warn && styles.inputWarn]}
      />
    </Field>
  );
}

function PriceValue({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
}) {
  const [text, setText] = useState(value === null ? '' : String(value));
  const [prev, setPrev] = useState(value);
  if (value !== prev) {
    setPrev(value);
    setText(value === null ? '' : String(value));
  }
  return (
    <Field label="Цена (лв)">
      <TextInput
        value={text}
        onChangeText={setText}
        onBlur={() => {
          const n = Number(text.replace(',', '.'));
          const v =
            text.trim() === '' || !Number.isFinite(n) || n < 0 ? null : Math.round(n * 100) / 100;
          if (v !== value) onChange(v);
          else setText(value === null ? '' : String(value));
        }}
        inputMode="decimal"
        keyboardType="decimal-pad"
        placeholder="0.00"
        placeholderTextColor={colors.textMuted}
        style={styles.input}
      />
    </Field>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg },
  field: { gap: spacing.xs, flexGrow: 1, flexBasis: 120, alignItems: 'flex-start' },
  label: { fontSize: fontSize.xs, color: colors.textMuted, fontWeight: fontWeight.medium },
  warnText: { color: colors.warning },
  hint: { fontSize: fontSize.xs, color: colors.textMuted },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  input: {
    alignSelf: 'stretch',
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.md,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  inputWarn: { backgroundColor: colors.lowConfidence, borderColor: colors.warning },
  multiline: { minHeight: 80, paddingTop: spacing.sm, textAlignVertical: 'top' },
});
