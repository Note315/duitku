// Duitku Design System - Warm Editorial Finance

import * as Font from 'expo-font';
import { Platform } from 'react-native';

// --- Font Sources ---
// Registered family names match the fontFamily values used across the app.
export const FONT_SOURCES = {
  'instrument-serif': require('@/assets/fonts/InstrumentSerif-Regular.ttf'),
  'dm-sans': require('@/assets/fonts/DMSans-Regular.ttf'),
  'dm-sans-500': require('@/assets/fonts/DMSans-Medium.ttf'),
  'dm-sans-600': require('@/assets/fonts/DMSans-SemiBold.ttf'),
  'ibm-plex-mono': require('@/assets/fonts/IBMPlexMono-Regular.ttf'),
  'ibm-plex-mono-500': require('@/assets/fonts/IBMPlexMono-Medium.ttf'),
  'ibm-plex-mono-600': require('@/assets/fonts/IBMPlexMono-SemiBold.ttf'),
} as const;

// --- Font Loading Hook ---
export const useAppFont = () => {
  const [fontsLoaded, fontError] = Font.useFonts(FONT_SOURCES);
  if (fontError) {
    throw fontError;
  }
  return fontsLoaded;
};

// --- WARNA TOKENS ---

export const Colors = {
  light: {
    text: '#1C1815',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
    primary: '#7A492E',
    primaryHover: '#5E3620',
    primaryContainer: '#DFD8C8',
    onPrimaryContainer: '#1C1815',
    primaryText: '#F3EFE4',
    onPrimary: '#F3EFE4',
    brandContainer: '#29211C',
    onBrandContainer: '#F3EFE4',
    surface: '#EAE4D7',
    surfaceContainer: '#F3EFE4',
    onSurface: '#1C1815',
    onSurfaceVariant: '#5E564E',
    onSurfaceDisabled: '#868E96',
    outline: '#C7BEB0',
    outlineVariant: '#D6CEC0',
    income: '#1E563D',
    incomeContainer: '#DCE5DC',
    onIncome: '#F3EFE4',
    onIncomeContainer: '#1E563D',
    expense: '#AD3E26',
    expenseContainer: '#EADAD3',
    onExpense: '#F3EFE4',
    onExpenseContainer: '#AB3D26',
    chartPine: '#244F3C',
    chartTerracotta: '#B55233',
    chartOchre: '#C2882B',
    chartSlate: '#395B73',
    chartTaupe: '#7D7368',
    background: '#FAF9F6',
    surfaceDisabled: '#E2E0DC',
    divider: '#C7BEB0',
  },
  dark: {
    text: '#F3EFE4',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#B0B4BA',
    primary: '#7A492E',
    primaryHover: '#5E3620',
    primaryContainer: '#DFD8C8',
    onPrimaryContainer: '#1C1815',
    primaryText: '#1C1815',
    onPrimary: '#F3EFE4',
    brandContainer: '#29211C',
    onBrandContainer: '#F3EFE4',
    surface: '#1C1916',
    surfaceContainer: '#24211D',
    onSurface: '#F3EFE4',
    onSurfaceVariant: '#B9B2A9',
    onSurfaceDisabled: '#6B6965',
    outline: '#6A5D55',
    outlineVariant: '#3E3631',
    income: '#7FC49A',
    incomeContainer: '#1E2F26',
    onIncome: '#7FC49A',
    onIncomeContainer: '#DCE5DC',
    expense: '#E58A72',
    expenseContainer: '#3A2A26',
    onExpense: '#E58A72',
    onExpenseContainer: '#F3EFE4',
    chartPine: '#4A6E5A',
    chartTerracotta: '#D47C6F',
    chartOchre: '#D4945A',
    chartSlate: '#5A6B7E',
    chartTaupe: '#8D8378',
    background: '#11100E',
    surfaceDisabled: '#3A3834',
    divider: '#5A4F4A',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

// --- EKSPORT PROPERTI YANG DIBUTUHKAN ---

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

// --- FONT CONFIGURATION ---

export const Fonts = {
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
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
  display: 'instrument-serif',
  headline: 'instrument-serif',
  title: 'dm-sans',
  body: 'dm-sans',
  label: 'dm-sans',
  amount: 'ibm-plex-mono',
  mono: 'ibm-plex-mono',
} as const;

export const FontSize = {
  displayLg: 40, displayMd: 32, headlineLg: 28, headlineMd: 24,
  titleLg: 18, titleMd: 15, bodyLg: 16, bodyMd: 14, bodySm: 12,
  labelLg: 14, labelSm: 12, labelXs: 11, amountLg: 28, amountMd: 14, amountSm: 12,
};

export const FontWeight = {
  thin: 100, extraLight: 200, light: 300, regular: 400,
  medium: 500, semiBold: 600, bold: 700, extraBold: 800, black: 900,
};

export const LineHeight = {
  display: 44 / 40, headline: 34 / 28, title: 24 / 18, body: 20 / 16, amount: 34 / 28,
};

// --- SKALA SPACING ---

export const Spacing = {
  half: 2, one: 4, two: 8, three: 16, four: 24, five: 32, six: 64,
  gutterXs: 4, gutterSm: 8, gutterMd: 16, gutterLg: 24, gutterXl: 32,
  pageMargin: 16, section: 24,
} as const;

// --- BORDER RADIUS ---

export const BorderRadius = {
  sm: 4, md: 6, lg: 8, xl: 12, full: 9999,
} as const;

// --- HELPER UTILITIES ---

export const formatCurrency = (amount: number): string => {
  if (isNaN(amount) || amount === 0) return 'Rp 0';
  const formatted = Math.abs(amount).toLocaleString('id-ID', {
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  });
  return amount >= 0 ? `Rp ${formatted}` : `Rp -${formatted}`;
};

export const formatDate = (date: Date | string | number): string => {
  const d = typeof date === 'object' ? date : new Date(date);
  const options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' };
  return d.toLocaleDateString('id-ID', options);
};

export const formatMonthYear = (date: Date | string | number): string => {
  const d = typeof date === 'object' ? date : new Date(date);
  const options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long' };
  return d.toLocaleDateString('id-ID', options);
};

export const getTransactionTypeColor = (type: 'income' | 'expense'): string => {
  return type === 'income' ? Colors.light.income : Colors.light.expense;
};

export const getTransactionTypeBackground = (type: 'income' | 'expense'): string => {
  return type === 'income' ? Colors.light.incomeContainer : Colors.light.expenseContainer;
};

// --- TYPOGRAFI STYLES ---

export const textStyles = {
  // Display (Instrument Serif Regular)
  displayLg: { fontFamily: 'instrument-serif', fontSize: FontSize.displayLg, lineHeight: LineHeight.display, letterSpacing: -0.4 },
  headlineLg: { fontFamily: 'instrument-serif', fontSize: FontSize.headlineLg, lineHeight: LineHeight.headline, letterSpacing: -0.4 },
  headlineMd: { fontFamily: 'instrument-serif', fontSize: FontSize.headlineMd, lineHeight: LineHeight.headline, letterSpacing: -0.4 },

  // Body (DM Sans Regular / SemiBold)
  titleLg: { fontFamily: 'dm-sans-600', fontSize: FontSize.titleLg, lineHeight: FontSize.titleLg * 1.33, letterSpacing: -0.15 },
  titleMd: { fontFamily: 'dm-sans-600', fontSize: FontSize.titleMd, lineHeight: FontSize.titleMd * 1.33, letterSpacing: 0 },
  bodyLg: { fontFamily: 'dm-sans', fontSize: FontSize.bodyLg, lineHeight: FontSize.bodyLg * LineHeight.body },
  bodyMd: { fontFamily: 'dm-sans', fontSize: FontSize.bodyMd, lineHeight: FontSize.bodyMd * LineHeight.body },
  bodySm: { fontFamily: 'dm-sans', fontSize: FontSize.bodySm, lineHeight: FontSize.bodySm * 1.33 },

  // Label (DM Sans Medium / SemiBold)
  labelLg: { fontFamily: 'dm-sans-600', fontSize: FontSize.labelLg, lineHeight: FontSize.labelLg * 1.43, letterSpacing: 0 },
  labelMd: { fontFamily: 'dm-sans-500', fontSize: FontSize.labelLg - 2, lineHeight: 1.5 },
  labelSm: { fontFamily: 'dm-sans-500', fontSize: FontSize.labelSm, lineHeight: 1.33, letterSpacing: 0.2 },

  // Amount (IBM Plex Mono Medium / SemiBold)
  amountLg: { fontFamily: 'ibm-plex-mono-600', fontSize: FontSize.amountLg, lineHeight: FontSize.amountLg * LineHeight.amount, letterSpacing: -0.5 },
  amountMd: { fontFamily: 'ibm-plex-mono-600', fontSize: FontSize.amountMd, lineHeight: FontSize.amountMd * LineHeight.amount, letterSpacing: -0.2 },
  amountSm: { fontFamily: 'ibm-plex-mono-500', fontSize: FontSize.amountSm, lineHeight: 1.33 },
};