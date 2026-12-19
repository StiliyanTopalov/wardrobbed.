/**
 * Design tokens — единственото място за цветове, отстъпи, радиуси и шрифтове.
 * Минималистично, неутрално, дрехите са героят.
 */

export const colors = {
  background: '#F6F5F2', // фон на приложението (топло off-white)
  surface: '#FFFFFF', // карти, листове
  itemCard: '#EEECE7', // неутрален фон зад дрехи с прозрачен фон
  text: '#1C1B19',
  textMuted: '#75716A',
  textInverse: '#FFFFFF',
  border: '#E2DFD8',
  primary: '#1C1B19', // основни бутони
  primaryPressed: '#3A3833',
  accent: '#A8875B', // дискретен топъл акцент (camel)
  success: '#4F7A5A',
  warning: '#B98A2E',
  danger: '#B4483C',
  lowConfidence: '#F3E6C8', // маркер за AI поле с ниско доверие
  overlay: 'rgba(28, 27, 25, 0.4)',
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const fontSize = {
  xxs: 10,
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 22,
  xxl: 28,
  display: 44,
} as const;

export const fontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

export const layout = {
  /** Максимална ширина на колоната в desktop браузър. */
  maxContentWidth: 480,
  tabBarHeight: 60,
  /** Съотношение на канваса в конструктора (ширина / височина). */
  canvasAspect: 3 / 4,
} as const;

export const theme = { colors, spacing, radius, fontSize, fontWeight, layout } as const;
export type Theme = typeof theme;
