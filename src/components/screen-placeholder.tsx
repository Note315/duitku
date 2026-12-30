import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BorderRadius, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ThemedText } from './themed-text';

type ScreenPlaceholderProps = {
  title: string;
  subtitle: string;
  icon?: LucideIcon;
  accent?: 'primary' | 'income' | 'expense';
};

export function ScreenPlaceholder({ title, subtitle, icon: Icon, accent = 'primary' }: ScreenPlaceholderProps) {
  const theme = useTheme();
  const accentColor = theme[accent];
  const accentBackground =
    accent === 'income'
      ? theme.incomeContainer
      : accent === 'expense'
        ? theme.expenseContainer
        : theme.primaryContainer;

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={styles.content}>
          <ThemedText style={styles.title}>{title}</ThemedText>
          <ThemedText themeColor="onSurfaceVariant" style={styles.subtitle}>
            {subtitle}
          </ThemedText>

          <View
            style={[
              styles.card,
              {
                backgroundColor: theme.surfaceContainer,
                borderColor: theme.outlineVariant,
              },
            ]}>
            {Icon && (
              <View style={[styles.iconWrap, { backgroundColor: accentBackground }]}>
                <Icon size={28} color={accentColor} strokeWidth={2} />
              </View>
            )}
            <ThemedText themeColor="onSurfaceVariant" style={styles.cardText}>
              This screen is a placeholder. The full experience is coming in the next phase.
            </ThemedText>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    alignItems: 'center',
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.five,
    paddingBottom: 120 + Spacing.four,
    gap: Spacing.two,
  },
  title: {
    fontFamily: 'instrument-serif',
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontFamily: 'dm-sans',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: Spacing.four,
  },
  card: {
    borderWidth: 1,
    borderRadius: BorderRadius.xl,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: {
    fontFamily: 'dm-sans',
    fontSize: 14,
    lineHeight: 22,
  },
});
