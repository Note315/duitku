import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { CircleHelp, Menu, RefreshCw } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import {
  BorderRadius,
  MaxContentWidth,
  Spacing,
  formatCurrency,
  formatMonthYear,
} from '@/constants/theme';
import {
  formatDayMonth,
  getCurrentMonth,
  getMonthRange,
  type MonthSelection,
} from '@/features/home/domain/month-range';
import { CategoryIcon } from '@/features/transactions/components/category-icon';
import { todayDateKey } from '@/features/transactions/components/date-field';
import { MonthSelector } from '@/features/transactions/components/month-selector';
import {
  getBalanceSummary,
  getTransactionTotals,
  getTransactionsInRange,
  type BalanceSummary,
  type TransactionTotals,
  type TransactionWithCategory,
} from '@/features/transactions/data/transaction-repository';
import { useBottomContentPadding } from '@/hooks/use-bottom-content-padding';
import { useTheme } from '@/hooks/use-theme';

const RECENT_INCOME_LIMIT = 2;
const RECENT_EXPENSE_LIMIT = 4;
const OPENING_BALANCE = 0;

function formatRelativeDay(dateKey: string): string {
  return dateKey === todayDateKey() ? 'Today' : formatDayMonth(dateKey);
}

export default function HomeScreen() {
  const theme = useTheme();
  const db = useSQLiteContext();
  const router = useRouter();
  const bottomPadding = useBottomContentPadding();

  const [month, setMonth] = useState<MonthSelection>(() => getCurrentMonth());
  const [balance, setBalance] = useState<BalanceSummary | null>(null);
  const [totals, setTotals] = useState<TransactionTotals | null>(null);
  const [incomeTransactions, setIncomeTransactions] = useState<TransactionWithCategory[]>([]);
  const [expenseTransactions, setExpenseTransactions] = useState<TransactionWithCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useFocusEffect(
    useCallback(() => {
      // reloadKey lets the retry control re-run this focus query.
      void reloadKey;
      let active = true;
      const range = getMonthRange(month);

      setLoading(true);
      setError(null);

      Promise.all([
        getBalanceSummary(db, OPENING_BALANCE),
        getTransactionTotals(db, range.startDate, range.endDate),
        getTransactionsInRange(db, range.startDate, range.endDate, {
          limit: RECENT_INCOME_LIMIT,
          type: 'income',
        }),
        getTransactionsInRange(db, range.startDate, range.endDate, {
          limit: RECENT_EXPENSE_LIMIT,
          type: 'expense',
        }),
      ])
        .then(([balanceResult, totalsResult, incomeRows, expenseRows]) => {
          if (!active) return;
          setBalance(balanceResult);
          setTotals(totalsResult);
          setIncomeTransactions(incomeRows);
          setExpenseTransactions(expenseRows);
        })
        .catch(() => {
          if (!active) return;
          setError('Could not load your dashboard from the local database.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });

      return () => {
        active = false;
      };
    }, [db, month, reloadKey])
  );

  const monthLabel = formatMonthYear(getMonthRange(month).date);
  const netCashFlow = totals?.netCashFlow ?? 0;
  const spentPercent =
    totals && totals.income > 0
      ? Math.round((totals.expenses / totals.income) * 100)
      : totals && totals.expenses > 0
        ? 100
        : 0;
  const progressWidth = `${Math.min(100, Math.max(0, spentPercent))}%` as const;

  const renderLedgerRows = (
    items: TransactionWithCategory[],
    type: 'income' | 'expense'
  ) => {
    const accent = type === 'income' ? theme.income : theme.expense;
    const emptyLabel = type === 'income' ? 'income' : 'expenses';

    if (items.length === 0) {
      return (
        <ThemedText themeColor="onSurfaceVariant" style={styles.emptyRowText}>
          No {emptyLabel} recorded for {monthLabel}.
        </ThemedText>
      );
    }

    return items.map((item, index) => {
      const title = item.description?.trim() || item.category_name;

      return (
        <View
          key={item.id}
          style={[
            styles.ledgerRow,
            index > 0 && {
              borderTopWidth: 1,
              borderTopColor: theme.outlineVariant,
            },
          ]}>
          <View style={styles.ledgerLeft}>
            <View style={[styles.ledgerBar, { backgroundColor: accent }]} />
            <CategoryIcon category={item.category_name} color={theme.onSurfaceVariant} />
            <View style={styles.ledgerBody}>
              <ThemedText style={styles.ledgerTitle} numberOfLines={1}>
                {title}
              </ThemedText>
              <ThemedText themeColor="onSurfaceVariant" style={styles.ledgerMeta} numberOfLines={1}>
                {item.category_name} · {formatRelativeDay(item.transaction_date)}
              </ThemedText>
            </View>
          </View>
          <ThemedText
            style={[styles.ledgerAmount, { color: accent }]}
            numberOfLines={1}
            adjustsFontSizeToFit>
            {type === 'income' ? '+' : '-'} {formatCurrency(item.amount)}
          </ThemedText>
        </View>
      );
    });
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPadding }]}
          showsVerticalScrollIndicator={false}>
          <View style={styles.content}>
          <View style={styles.topBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open settings"
              hitSlop={4}
              onPress={() => router.push('/settings')}
              style={({ pressed }) => [
                styles.iconButton,
                {
                  backgroundColor: theme.surfaceContainer,
                  borderColor: theme.outline,
                },
                pressed && styles.pressed,
              ]}>
              <Menu size={20} color={theme.onSurface} strokeWidth={2} />
            </Pressable>

            <MonthSelector value={month} onChange={setMonth} />

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open reports"
              hitSlop={4}
              onPress={() => router.push('/reports')}
              style={({ pressed }) => [
                styles.iconButton,
                {
                  backgroundColor: theme.surfaceContainer,
                  borderColor: theme.outline,
                },
                pressed && styles.pressed,
              ]}>
              <CircleHelp size={20} color={theme.onSurface} strokeWidth={2} />
            </Pressable>
          </View>

          <View style={styles.mainContent}>
          <View style={styles.monthHeading}>
            <ThemedText themeColor="onSurfaceVariant" style={styles.journalLabel}>
              Duitku Journal
            </ThemedText>
            <ThemedText style={styles.monthHeadingText}>{monthLabel}</ThemedText>
          </View>

          {loading ? (
            <View
              style={[
                styles.stateCard,
                {
                  backgroundColor: theme.surfaceContainer,
                  borderColor: theme.outline,
                },
              ]}>
              <ActivityIndicator size="small" color={theme.primary} />
              <ThemedText themeColor="onSurfaceVariant" style={styles.stateText}>
                Loading your dashboard…
              </ThemedText>
            </View>
          ) : error ? (
            <View
              style={[
                styles.stateCard,
                {
                  backgroundColor: theme.expenseContainer,
                  borderColor: theme.expense,
                },
              ]}>
              <ThemedText style={styles.stateTitle}>Dashboard unavailable</ThemedText>
              <ThemedText themeColor="onSurface" style={styles.stateText}>
                {error}
              </ThemedText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Retry loading dashboard"
                onPress={() => setReloadKey((key) => key + 1)}
                style={({ pressed }) => [
                  styles.retryButton,
                  { borderColor: theme.expense },
                  pressed && styles.pressed,
                ]}>
                <RefreshCw size={14} color={theme.expense} />
                <ThemedText themeColor="expense" style={styles.retryText}>
                  Try again
                </ThemedText>
              </Pressable>
            </View>
          ) : balance && totals ? (
            <>
              <View style={[styles.balanceCard, { borderColor: theme.outline }]}>
                <View style={[styles.balanceHero, { backgroundColor: theme.primary }]}>
                  <View style={styles.balanceTopRow}>
                    <ThemedText style={styles.balanceLabel}>Balance</ThemedText>
                    <ThemedText style={styles.spentLabel}>{spentPercent}% spent</ThemedText>
                  </View>
                  <ThemedText
                    style={styles.balanceAmount}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.6}>
                    {formatCurrency(balance.currentBalance)}
                  </ThemedText>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: progressWidth }]} />
                  </View>
                  <ThemedText style={styles.balanceHint}>
                    Opening Rp {balance.openingBalance.toLocaleString('id-ID')} + all income −
                    all expenses
                  </ThemedText>
                </View>

                <View
                  style={[
                    styles.balanceStrip,
                    {
                      backgroundColor: theme.surfaceContainer,
                      borderTopColor: theme.outline,
                    },
                  ]}>
                  <View style={styles.stripColumn}>
                    <ThemedText themeColor="onSurfaceVariant" style={styles.stripLabel}>
                      Income
                    </ThemedText>
                    <ThemedText
                      style={[styles.stripAmount, { color: theme.income }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.7}>
                      {formatCurrency(totals.income)}
                    </ThemedText>
                  </View>
                  <View
                    style={[styles.stripDivider, { backgroundColor: theme.outline }]}
                  />
                  <View style={styles.stripColumn}>
                    <ThemedText themeColor="onSurfaceVariant" style={styles.stripLabel}>
                      Expenses
                    </ThemedText>
                    <ThemedText
                      style={[styles.stripAmount, { color: theme.expense }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.7}>
                      {formatCurrency(totals.expenses)}
                    </ThemedText>
                  </View>
                </View>

                <View
                  style={[
                    styles.netStrip,
                    {
                      backgroundColor: theme.surfaceContainer,
                      borderTopColor: theme.outline,
                    },
                  ]}>
                  <ThemedText themeColor="onSurfaceVariant" style={styles.netLabel}>
                    Net cash flow this month
                  </ThemedText>
                  <ThemedText
                    style={[
                      styles.netAmount,
                      { color: netCashFlow >= 0 ? theme.income : theme.expense },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}>
                    {formatCurrency(netCashFlow)}
                  </ThemedText>
                </View>
              </View>

              <View style={styles.ledgerSection}>
                <View style={styles.sectionTitleRow}>
                  <ThemedText style={styles.sectionTitle}>Income</ThemedText>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="See all income transactions"
                    onPress={() => router.push('/history')}
                    style={({ pressed }) => pressed && styles.pressed}>
                    <ThemedText themeColor="onSurfaceVariant" style={styles.seeAllText}>
                      See All
                    </ThemedText>
                  </Pressable>
                </View>
                <View
                  style={[
                    styles.ledgerList,
                    { borderColor: theme.outlineVariant },
                  ]}>
                  {renderLedgerRows(incomeTransactions, 'income')}
                </View>
              </View>

              <View style={styles.ledgerSection}>
                <View style={styles.sectionTitleRow}>
                  <ThemedText style={styles.sectionTitle}>Expenses</ThemedText>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="See all expense transactions"
                    onPress={() => router.push('/history')}
                    style={({ pressed }) => pressed && styles.pressed}>
                    <ThemedText themeColor="onSurfaceVariant" style={styles.seeAllText}>
                      See All
                    </ThemedText>
                  </Pressable>
                </View>
                <View
                  style={[
                    styles.ledgerList,
                    { borderColor: theme.outlineVariant },
                  ]}>
                  {renderLedgerRows(expenseTransactions, 'expense')}
                </View>
              </View>
            </>
          ) : null}
          </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    flex: 1,
    width: '100%',
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.gutterLg,
    flexGrow: 1,
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.gutterMd,
  },
  mainContent: {
    gap: Spacing.section,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconButton: {
    width: 36,
    height: 36,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthHeading: {
    alignItems: 'center',
    gap: Spacing.one,
  },
  journalLabel: {
    fontFamily: 'dm-sans-500',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  monthHeadingText: {
    fontFamily: 'instrument-serif',
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  stateCard: {
    width: '100%',
    alignSelf: 'stretch',
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.four,
    alignItems: 'center',
    gap: Spacing.two,
  },
  stateTitle: {
    fontFamily: 'dm-sans-600',
    fontSize: 15,
    lineHeight: 20,
  },
  stateText: {
    fontFamily: 'dm-sans',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  retryButton: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  retryText: {
    fontFamily: 'dm-sans-600',
    fontSize: 12,
    lineHeight: 16,
  },
  balanceCard: {
    width: '100%',
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    alignSelf: 'stretch',
    overflow: 'hidden',
  },
  balanceHero: {
    padding: Spacing.gutterLg,
    gap: 0,
    borderTopLeftRadius: BorderRadius.md - 1,
    borderTopRightRadius: BorderRadius.md - 1,
  },
  balanceTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.gutterSm,
  },
  balanceLabel: {
    flexShrink: 1,
    color: '#F3EFE4',
    opacity: 0.9,
    fontFamily: 'dm-sans-500',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  spentLabel: {
    flexShrink: 1,
    color: '#F3EFE4',
    opacity: 0.9,
    fontFamily: 'ibm-plex-mono',
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'right',
  },
  balanceAmount: {
    width: '100%',
    marginTop: Spacing.gutterXs,
    color: '#F3EFE4',
    fontFamily: 'ibm-plex-mono-600',
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.5,
  },
  progressTrack: {
    height: 6,
    borderRadius: BorderRadius.sm,
    backgroundColor: 'rgba(243, 239, 228, 0.25)',
    overflow: 'hidden',
    marginTop: Spacing.gutterMd,
  },
  progressFill: {
    height: '100%',
    borderRadius: BorderRadius.sm,
    backgroundColor: '#F3EFE4',
  },
  balanceHint: {
    marginTop: Spacing.gutterSm,
    color: '#F3EFE4',
    opacity: 0.8,
    fontFamily: 'dm-sans',
    fontSize: 12,
    lineHeight: 16,
  },
  balanceStrip: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderTopWidth: 1,
  },
  stripColumn: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    gap: Spacing.one,
  },
  stripDivider: {
    width: 1,
  },
  stripLabel: {
    fontFamily: 'dm-sans',
    fontSize: 12,
    lineHeight: 16,
  },
  stripAmount: {
    fontFamily: 'ibm-plex-mono-600',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  netStrip: {
    borderTopWidth: 1,
    borderBottomLeftRadius: BorderRadius.md - 1,
    borderBottomRightRadius: BorderRadius.md - 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  netLabel: {
    flex: 1,
    minWidth: 0,
    fontFamily: 'dm-sans',
    fontSize: 12,
    lineHeight: 16,
  },
  netAmount: {
    flexShrink: 1,
    fontFamily: 'ibm-plex-mono-600',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: -0.2,
    textAlign: 'right',
  },
  ledgerSection: {
    gap: Spacing.two,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  sectionTitle: {
    fontFamily: 'instrument-serif',
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  seeAllText: {
    fontFamily: 'dm-sans-500',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
  },
  ledgerList: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  ledgerRow: {
    paddingVertical: Spacing.gutterMd,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.gutterMd,
  },
  ledgerLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  ledgerBar: {
    width: 2,
    height: 24,
    flexShrink: 0,
  },
  ledgerBody: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  ledgerTitle: {
    fontFamily: 'dm-sans-600',
    fontSize: 15,
    lineHeight: 20,
  },
  ledgerMeta: {
    fontFamily: 'ibm-plex-mono',
    fontSize: 12,
    lineHeight: 16,
  },
  ledgerAmount: {
    flexShrink: 1,
    minWidth: 0,
    maxWidth: '46%',
    fontFamily: 'ibm-plex-mono-600',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: -0.2,
    textAlign: 'right',
  },
  emptyRowText: {
    paddingVertical: Spacing.three,
    fontFamily: 'dm-sans',
    fontSize: 13,
    lineHeight: 19,
  },
  pressed: {
    opacity: 0.7,
  },
});
