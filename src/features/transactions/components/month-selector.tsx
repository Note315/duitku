import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BorderRadius, Spacing } from '@/constants/theme';
import {
  formatShortMonthYear,
  getMonthRange,
  shiftMonth,
  type MonthSelection,
} from '@/features/home/domain/month-range';
import { useTheme } from '@/hooks/use-theme';

type MonthSelectorProps = {
  value: MonthSelection;
  onChange: (next: MonthSelection) => void;
};

export function MonthSelector({ value, onChange }: MonthSelectorProps) {
  const theme = useTheme();
  const label = formatShortMonthYear(getMonthRange(value).date);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.surfaceContainer,
          borderColor: theme.outline,
        },
      ]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Previous month"
        hitSlop={6}
        onPress={() => onChange(shiftMonth(value, -1))}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <ChevronLeft size={18} color={theme.onSurfaceVariant} strokeWidth={2} />
      </Pressable>
      <ThemedText style={styles.label}>{label}</ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Next month"
        hitSlop={6}
        onPress={() => onChange(shiftMonth(value, 1))}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <ChevronRight size={18} color={theme.onSurfaceVariant} strokeWidth={2} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.gutterSm,
    paddingVertical: Spacing.gutterXs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterXs,
  },
  button: {
    width: 24,
    height: 24,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: 'dm-sans-500',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
    paddingHorizontal: Spacing.gutterXs,
    minWidth: 54,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.65,
  },
});
