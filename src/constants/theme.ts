/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#1B1815',
    background: '#F6F1E8',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#EDE5D8',
    textSecondary: '#6B645A',
    link: '#3C87F7',
    danger: '#C93A00',
    accent: '#FF5C00',
    /** Small labels on cream — AA (~4.9:1). Use for text; keep `accent` for surfaces. */
    accentText: '#B84200',
    onAccent: '#180E05',
    accentSoft: '#FF5C001F',
  },
  dark: {
    text: '#F5F2ED',
    background: '#000000',
    backgroundElement: '#1C1A17',
    backgroundSelected: '#2B2823',
    textSecondary: '#A39D93',
    link: '#6FA8FF',
    danger: '#FF6961',
    accent: '#FF5C00',
    /** Same vivid orange on OLED — already ≥4.5:1 for small text. */
    accentText: '#FF5C00',
    onAccent: '#180E05',
    accentSoft: '#FF5C0029',
  },
} as const;

/**
 * Corner radii — bento cards are the signature shape of the visual identity
 * (see design-system/MASTER.md).
 */
export const Radius = {
  card: 24,
  control: 14,
  pill: 999,
} as const;

/**
 * Sanctioned overlays for content sitting ON the accent surface — the only
 * non-token colors allowed by design-system/MASTER.md. `chip` is lighter so
 * `onAccent` text on it keeps AA contrast; `track` is non-text (3:1 rule).
 */
export const AccentOverlay = {
  chip: 'rgba(0,0,0,0.12)',
  track: 'rgba(0,0,0,0.18)',
} as const;

/**
 * Backdrop behind modal sheets (date picker). Same in both modes: it dims
 * the page to signal dismissal, per the blur/scrim rule in MASTER.md.
 */
export const Scrim = 'rgba(0,0,0,0.5)';

/**
 * Categorical palette for DATA SERIES ONLY (expense-share segments, legends)
 * — never for chrome (design-system/MASTER.md). Same in both modes; slices
 * are separated by background gaps, and meaning always ships with a label.
 */
export const ChartPalette = [
  '#FF5C00',
  '#FFB020',
  '#2FB8A6',
  '#4F8EF7',
  '#B47AFF',
] as const;

/**
 * Neutral tail color for the grouped "Otros" expense slice. Lives here with
 * ChartPalette so every widget series color is centralized: the native iOS
 * widget can't resolve `textSecondary` off-theme, so it pins this mid-gray,
 * legible on both the cream (light) and black (dark) widget backgrounds.
 */
export const ChartPaletteOthersHex = '#8A8A8A';

/**
 * Native-splash handoff backgrounds — MUST match the expo-splash-screen
 * plugin config in app.json (cream in light, pure black in dark).
 */
export const BrandSplash = {
  light: '#F6F1E8',
  dark: '#000000',
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

/**
 * Motion tokens (design-system/MASTER.md § Motion). One rhythm for the whole
 * app: entrances 220ms ease-out, exits ~65% of that, 40ms stagger per item,
 * and a gentle spring for data fills (progress bars, chart bars).
 */
export const Motion = {
  enterMs: 220,
  exitMs: 140,
  staggerMs: 40,
  spring: { damping: 18, stiffness: 180 },
} as const;
