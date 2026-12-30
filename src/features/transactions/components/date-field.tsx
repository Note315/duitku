import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { BorderRadius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ThemedText } from '@/components/themed-text';

const WEEKDAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateKey(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatDisplayDate(value: string): string {
  return parseDateKey(value).toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function todayDateKey(): string {
  return toDateKey(new Date());
}

type DateFieldProps = {
  value: string;
  onChange: (value: string) => void;
  error?: string;
};

export function DateField({ value, onChange, error }: DateFieldProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => {
    const date = parseDateKey(value);
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });

  const selected = parseDateKey(value);
  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = new Date(year, month, 1).getDay();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const openPicker = () => {
    const current = parseDateKey(value);
    setViewMonth(new Date(current.getFullYear(), current.getMonth(), 1));
    setOpen(true);
  };

  const shiftMonth = (delta: number) => {
    setViewMonth((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));
  };

  const selectDay = (day: number) => {
    onChange(toDateKey(new Date(year, month, day)));
    setOpen(false);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Select transaction date"
        onPress={openPicker}
        style={[
          styles.field,
          {
            backgroundColor: theme.surfaceContainer,
            borderColor: error ? theme.expense : theme.outline,
          },
        ]}>
        <View style={styles.fieldLeft}>
          <CalendarDays size={20} color={theme.onSurfaceVariant} strokeWidth={2} />
          <ThemedText style={styles.fieldValue}>{formatDisplayDate(value)}</ThemedText>
        </View>
      </Pressable>
      {error ? (
        <ThemedText themeColor="expense" style={styles.error}>
          {error}
        </ThemedText>
      ) : null}

      <Modal
        visible={open}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setOpen(false)}>
        <View style={styles.modalRoot}>
          <Pressable
            accessibilityLabel="Close date picker"
            style={[styles.backdrop, { backgroundColor: 'rgba(17, 16, 14, 0.45)' }]}
            onPress={() => setOpen(false)}
          />
          <View
            style={[
              styles.card,
              {
                backgroundColor: theme.surfaceContainer,
                borderColor: theme.outlineVariant,
              },
            ]}>
            <View style={styles.header}>
              <Pressable
                accessibilityLabel="Previous month"
                onPress={() => shiftMonth(-1)}
                style={styles.iconButton}>
                <ChevronLeft size={22} color={theme.onSurface} />
              </Pressable>
              <ThemedText style={styles.monthTitle}>
                {viewMonth.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
              </ThemedText>
              <Pressable
                accessibilityLabel="Next month"
                onPress={() => shiftMonth(1)}
                style={styles.iconButton}>
                <ChevronRight size={22} color={theme.onSurface} />
              </Pressable>
              <Pressable
                accessibilityLabel="Close date picker"
                onPress={() => setOpen(false)}
                style={styles.closeButton}>
                <X size={20} color={theme.onSurfaceVariant} />
              </Pressable>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS.map((day) => (
                <ThemedText
                  key={day}
                  themeColor="onSurfaceVariant"
                  style={styles.weekday}>
                  {day}
                </ThemedText>
              ))}
            </View>

            <View style={styles.grid}>
              {cells.map((day, index) => {
                if (day === null) {
                  return <View key={`blank-${index}`} style={styles.dayCell} />;
                }
                const date = new Date(year, month, day);
                const isSelected =
                  date.getFullYear() === selected.getFullYear() &&
                  date.getMonth() === selected.getMonth() &&
                  date.getDate() === selected.getDate();
                const isToday = toDateKey(date) === todayDateKey();

                return (
                  <Pressable
                    key={`${year}-${month}-${day}`}
                    accessibilityRole="button"
                    accessibilityLabel={`${day} ${viewMonth.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}`}
                    onPress={() => selectDay(day)}
                    style={styles.dayCell}>
                    <View
                      style={[
                        styles.dayCircle,
                        isToday && { borderColor: theme.outline },
                        isSelected && { backgroundColor: theme.primary, borderColor: theme.primary },
                      ]}>
                      <ThemedText
                        style={[
                          styles.dayText,
                          { color: isSelected ? '#F3EFE4' : theme.onSurface },
                          isSelected && styles.dayTextSelected,
                        ]}>
                        {day}
                      </ThemedText>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                onChange(todayDateKey());
                setOpen(false);
              }}
              style={[styles.todayButton, { borderColor: theme.outlineVariant }]}>
              <ThemedText themeColor="primary" style={styles.todayText}>
                Use today
              </ThemedText>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    minHeight: 54,
    borderWidth: 1,
    borderRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  fieldValue: {
    fontFamily: 'ibm-plex-mono-500',
    fontSize: 14,
    lineHeight: 20,
  },
  error: {
    fontFamily: 'dm-sans',
    fontSize: 12,
    lineHeight: 16,
    marginTop: -Spacing.two,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.three,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderWidth: 1,
    borderRadius: BorderRadius.xl,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.full,
  },
  closeButton: {
    width: 40,
    height: 40,
    marginLeft: 'auto',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.full,
  },
  monthTitle: {
    fontFamily: 'instrument-serif',
    fontSize: 24,
    lineHeight: 28,
    flexShrink: 1,
  },
  weekRow: {
    flexDirection: 'row',
    marginTop: Spacing.one,
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontFamily: 'dm-sans-500',
    fontSize: 11,
    lineHeight: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircle: {
    width: 38,
    height: 38,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontFamily: 'dm-sans-500',
    fontSize: 14,
    lineHeight: 18,
  },
  dayTextSelected: {
    fontFamily: 'dm-sans-600',
  },
  todayButton: {
    alignSelf: 'center',
    borderWidth: 1,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    marginTop: Spacing.one,
  },
  todayText: {
    fontFamily: 'dm-sans-600',
    fontSize: 13,
    lineHeight: 18,
  },
});
