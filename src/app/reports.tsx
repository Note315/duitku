import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { RefreshCw } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, G } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { BorderRadius, MaxContentWidth, Spacing, formatCurrency } from '@/constants/theme';
import {
  getCurrentMonth,
  getMonthKey,
  getMonthRange,
  shiftMonth,
  type MonthSelection,
} from '@/features/home/domain/month-range';
import { CategoryIcon } from '@/features/transactions/components/category-icon';
import { MonthSelector } from '@/features/transactions/components/month-selector';
import {
  getMonthlyTotals,
  getTransactionTotals,
  getTransactionsInRange,
  type MonthlyTotals,
  type TransactionTotals,
  type TransactionWithCategory,
} from '@/features/transactions/data/transaction-repository';
import { useBottomContentPadding } from '@/hooks/use-bottom-content-padding';
import { useTheme } from '@/hooks/use-theme';

const ON_PRIMARY = '#F3EFE4';
const DONUT_RADIUS = 44;
const DONUT_STROKE = 16;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

interface ExpenseSlice {
  name: string;
  amount: number;
  percent: number;
  color: string;
}

function formatMonthShort(selection: MonthSelection): string {
  return getMonthRange(selection).date.toLocaleDateString('id-ID', { month: 'short' });
}

function percentHeight(value: number, max: number): `${number}%` {
  if (value <= 0) return '0%';
  return `${Math.max(4, Math.min(100, (value / max) * 100))}%`;
}

export default function ReportsScreen() {
  const theme = useTheme();
  const db = useSQLiteContext();
  const router = useRouter();
  const bottomPadding = useBottomContentPadding();

  const [month, setMonth] = useState<MonthSelection>(() => getCurrentMonth());
  const [totals, setTotals] = useState<TransactionTotals | null>(null);
  const [transactions, setTransactions] = useState<TransactionWithCategory[]>([]);
  const [monthlyTotals, setMonthlyTotals] = useState<MonthlyTotals[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useFocusEffect(
    useCallback(() => {
      // reloadKey lets the retry control re-run this focus query.
      void reloadKey;
      let active = true;
      const range = getMonthRange(month);
      const trendStart = getMonthRange(shiftMonth(month, -5)).startDate;

      setLoading(true);
      setError(null);

      Promise.all([
        getTransactionTotals(db, range.startDate, range.endDate),
        getTransactionsInRange(db, range.startDate, range.endDate),
        getMonthlyTotals(db, trendStart, range.endDate),
      ])
        .then(([totalsResult, rows, trendRows]) => {
          if (!active) return;
          setTotals(totalsResult);
          setTransactions(rows);
          setMonthlyTotals(trendRows);
        })
        .catch(() => {
          if (!active) return;
          setError('Could not load report data from the local database.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });

      return () => {
        active = false;
      };
    }, [db, month, reloadKey])
  );

  const expenseByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of transactions) {
      if (item.type !== 'expense') continue;
      map.set(item.category_name, (map.get(item.category_name) ?? 0) + item.amount);
    }
    return Array.from(map.entries())
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [transactions]);

  const totalExpenses = totals?.expenses ?? 0;

  const slices = useMemo<ExpenseSlice[]>(() => {
    if (totalExpenses <= 0 || expenseByCategory.length === 0) return [];

    let displayRows = expenseByCategory;
    if (expenseByCategory.length > 5) {
      const top = expenseByCategory.slice(0, 4);
      const rest = expenseByCategory.slice(4).reduce((sum, item) => sum + item.amount, 0);
      displayRows = [...top, { name: 'Other', amount: rest }];
    }

    const palette = [
      theme.chartPine,
      theme.chartTerracotta,
      theme.chartOchre,
      theme.chartSlate,
      theme.chartTaupe,
    ];

    return displayRows.map((item, index) => ({
      name: item.name,
      amount: item.amount,
      percent: (item.amount / totalExpenses) * 100,
      color: palette[index % palette.length],
    }));
  }, [expenseByCategory, totalExpenses, theme]);

  const trend = useMemo(() => {
    const byMonth = new Map(monthlyTotals.map((item) => [item.month, item]));
    const rows = Array.from({ length: 6 }, (_, index) => {
      const selection = shiftMonth(month, index - 5);
      const key = getMonthKey(selection);
      const data = byMonth.get(key);
      return {
        key,
        label: formatMonthShort(selection),
        selected: selection.year === month.year && selection.month === month.month,
        income: data?.income ?? 0,
        expenses: data?.expenses ?? 0,
      };
    });
    const max = Math.max(
      1,
      ...rows.flatMap((row) => [row.income, row.expenses])
    );
    return { rows, max };
  }, [monthlyTotals, month]);

  const hasMonthData = transactions.length > 0;

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPadding }]}
          showsVerticalScrollIndicator={false}>
          <View style={styles.content}>
          <View style={styles.header}>
            <ThemedText style={styles.title}>Reports</ThemedText>
            <MonthSelector value={month} onChange={setMonth} />
          </View>

          <View style={styles.mainContent}>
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
                Loading your reports…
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
              <ThemedText style={styles.stateTitle}>Reports unavailable</ThemedText>
              <ThemedText themeColor="onSurface" style={styles.stateText}>
                {error}
              </ThemedText>
              <Pressable
                accessibilityRole="button"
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
          ) : totals ? (
            <>
              <View style={styles.section}>
                <ThemedText style={styles.sectionTitle}>Monthly Overview</ThemedText>
                <View
                  style={[
                    styles.overviewStrip,
                    { borderColor: theme.outlineVariant },
                  ]}>
                  <View style={[styles.overviewCol, styles.overviewColFirst]}>
                    <ThemedText themeColor="onSurfaceVariant" style={styles.overviewLabel}>
                      Income
                    </ThemedText>
                    <ThemedText
                      style={[styles.overviewAmount, { color: theme.income }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.65}>
                      {formatCurrency(totals.income)}
                    </ThemedText>
                  </View>
                  <View
                    style={[styles.overviewDivider, { backgroundColor: theme.outlineVariant }]}
                  />
                  <View style={[styles.overviewCol, styles.overviewColMiddle]}>
                    <ThemedText themeColor="onSurfaceVariant" style={styles.overviewLabel}>
                      Expenses
                    </ThemedText>
                    <ThemedText
                      style={[styles.overviewAmount, { color: theme.expense }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.65}>
                      {formatCurrency(totals.expenses)}
                    </ThemedText>
                  </View>
                  <View
                    style={[styles.overviewDivider, { backgroundColor: theme.outlineVariant }]}
                  />
                  <View style={[styles.overviewCol, styles.overviewColLast]}>
                    <ThemedText themeColor="onSurfaceVariant" style={styles.overviewLabel}>
                      Net
                    </ThemedText>
                    <ThemedText
                      style={[styles.overviewAmount, { color: theme.onSurface }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.65}>
                      {formatCurrency(totals.netCashFlow)}
                    </ThemedText>
                  </View>
                </View>
              </View>

              {!hasMonthData ? (
                <View
                  style={[
                    styles.emptyCard,
                    {
                      backgroundColor: theme.surfaceContainer,
                      borderColor: theme.outline,
                    },
                  ]}>
                  <View
                    style={[styles.emptyIcon, { backgroundColor: theme.primaryContainer }]}>
                    <CategoryIcon
                      category="other"
                      size={24}
                      color="#1C1815"
                    />
                  </View>
                  <ThemedText style={styles.emptyTitle}>No data for this month</ThemedText>
                  <ThemedText themeColor="onSurfaceVariant" style={styles.emptyText}>
                    Add an income or expense transaction to see charts and category insights.
                  </ThemedText>
                  <Pressable
                    accessibilityRole="button"
                    hitSlop={4}
                    onPress={() => router.push('/add')}
                    style={({ pressed }) => [
                      styles.emptyButton,
                      {
                        backgroundColor: theme.primary,
                        borderColor: theme.outline,
                      },
                      pressed && styles.pressed,
                    ]}>
                    <ThemedText style={styles.emptyButtonText}>Add Transaction</ThemedText>
                  </Pressable>
                </View>
              ) : (
                <>
                  <View
                    style={[
                      styles.panel,
                      {
                        backgroundColor: theme.surfaceContainer,
                        borderColor: theme.outline,
                      },
                    ]}>
                    <View style={styles.panelHeader}>
                      <ThemedText style={styles.panelTitle}>Expense Breakdown</ThemedText>
                      <ThemedText themeColor="onSurfaceVariant" style={styles.panelMeta}>
                        {formatCurrency(totalExpenses)}
                      </ThemedText>
                    </View>

                    <View style={styles.donutWrap}>
                      <View style={styles.donutBox}>
                        <Svg width={160} height={160} viewBox="0 0 120 120">
                          <Circle
                            cx={60}
                            cy={60}
                            r={DONUT_RADIUS}
                            fill="none"
                            stroke={theme.outlineVariant}
                            strokeWidth={DONUT_STROKE}
                          />
                          <G rotation={-90} origin="60, 60">
                            {slices.map((slice) => {
                              const offset = slices
                                .slice(0, slices.indexOf(slice))
                                .reduce((sum, item) => sum + item.percent, 0);
                              const length =
                                totalExpenses > 0
                                  ? (slice.amount / totalExpenses) * DONUT_CIRCUMFERENCE
                                  : 0;
                              return (
                                <Circle
                                  key={slice.name}
                                  cx={60}
                                  cy={60}
                                  r={DONUT_RADIUS}
                                  fill="none"
                                  stroke={slice.color}
                                  strokeWidth={DONUT_STROKE}
                                  strokeDasharray={`${length} ${DONUT_CIRCUMFERENCE}`}
                                  strokeDashoffset={-((offset / 100) * DONUT_CIRCUMFERENCE)}
                                />
                              );
                            })}
                          </G>
                        </Svg>
                        <View style={styles.donutCenter} pointerEvents="none">
                          <ThemedText themeColor="onSurfaceVariant" style={styles.donutLabel}>
                            Total
                          </ThemedText>
                          <ThemedText
                            style={styles.donutTotal}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.6}>
                            {formatCurrency(totalExpenses)}
                          </ThemedText>
                        </View>
                      </View>
                    </View>

                    {slices.length === 0 ? (
                      <ThemedText themeColor="onSurfaceVariant" style={styles.panelEmpty}>
                        No expenses recorded for this month.
                      </ThemedText>
                    ) : (
                      <View style={styles.legend}>
                        {slices.map((slice) => (
                          <View key={slice.name} style={styles.legendRow}>
                            <View style={styles.legendLeft}>
                              <View
                                style={[
                                  styles.legendDot,
                                  { backgroundColor: slice.color },
                                ]}
                              />
                              <ThemedText style={styles.legendName} numberOfLines={1}>
                                {slice.name}
                              </ThemedText>
                              <ThemedText
                                themeColor="onSurfaceVariant"
                                style={styles.legendPercent}>
                                {Math.round(slice.percent)}%
                              </ThemedText>
                            </View>
                            <ThemedText
                              style={styles.legendAmount}
                              numberOfLines={1}
                              adjustsFontSizeToFit
                              minimumFontScale={0.65}>
                              {formatCurrency(slice.amount)}
                            </ThemedText>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>

                  <View
                    style={[
                      styles.panel,
                      {
                        backgroundColor: theme.surfaceContainer,
                        borderColor: theme.outline,
                      },
                    ]}>
                    <View style={styles.panelHeader}>
                      <ThemedText style={styles.panelTitle}>6-Month Trend</ThemedText>
                      <View style={styles.trendLegend}>
                        <View style={styles.trendLegendItem}>
                          <View
                            style={[
                              styles.trendLegendDot,
                              { backgroundColor: theme.chartPine },
                            ]}
                          />
                          <ThemedText themeColor="onSurfaceVariant" style={styles.trendLegendText}>
                            Income
                          </ThemedText>
                        </View>
                        <View style={styles.trendLegendItem}>
                          <View
                            style={[
                              styles.trendLegendDot,
                              { backgroundColor: theme.chartTerracotta },
                            ]}
                          />
                          <ThemedText themeColor="onSurfaceVariant" style={styles.trendLegendText}>
                            Expense
                          </ThemedText>
                        </View>
                      </View>
                    </View>

                    <View style={styles.trendGrid}>
                      {trend.rows.map((row) => (
                        <View key={row.key} style={styles.trendColumn}>
                          <View style={styles.trendBars}>
                            <View
                              style={[
                                styles.trendBar,
                                {
                                  height: percentHeight(row.income, trend.max),
                                  backgroundColor: theme.chartPine,
                                },
                              ]}
                            />
                            <View
                              style={[
                                styles.trendBar,
                                {
                                  height: percentHeight(row.expenses, trend.max),
                                  backgroundColor: theme.chartTerracotta,
                                },
                              ]}
                            />
                          </View>
                          <ThemedText
                            themeColor={row.selected ? 'onSurface' : 'onSurfaceVariant'}
                            style={[
                              styles.trendMonth,
                              row.selected && styles.trendMonthSelected,
                            ]}>
                            {row.label}
                          </ThemedText>
                        </View>
                      ))}
                    </View>
                  </View>

                  <View style={styles.section}>
                    <ThemedText style={styles.sectionTitle}>Category Summary</ThemedText>
                    {expenseByCategory.length === 0 ? (
                      <View
                        style={[
                          styles.emptyCategory,
                          { borderColor: theme.outlineVariant },
                        ]}>
                        <ThemedText themeColor="onSurfaceVariant" style={styles.panelEmpty}>
                          No expenses recorded for this month.
                        </ThemedText>
                      </View>
                    ) : (
                      <View
                        style={[
                          styles.categoryList,
                          { borderColor: theme.outlineVariant },
                        ]}>
                        {expenseByCategory.map((item, index) => (
                          <View
                            key={item.name}
                            style={[
                              styles.categoryRow,
                              index > 0 && {
                                borderTopWidth: 1,
                                borderTopColor: theme.outlineVariant,
                              },
                            ]}>
                            <View style={styles.categoryLeft}>
                              <View
                                style={[
                                  styles.categoryBar,
                                  { backgroundColor: theme.expense },
                                ]}
                              />
                              <CategoryIcon
                                category={item.name}
                                color={theme.onSurfaceVariant}
                              />
                              <ThemedText style={styles.categoryName} numberOfLines={1}>
                                {item.name}
                              </ThemedText>
                            </View>
                            <ThemedText
                              style={[styles.categoryAmount, { color: theme.expense }]}
                              numberOfLines={1}
                              adjustsFontSizeToFit
                              minimumFontScale={0.65}>
                              {formatCurrency(item.amount)}
                            </ThemedText>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                </>
              )}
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
    gap: Spacing.gutterLg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  title: {
    fontFamily: 'instrument-serif',
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.4,
    flexShrink: 1,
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
  section: {
    gap: Spacing.gutterSm,
  },
  sectionTitle: {
    fontFamily: 'instrument-serif',
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  overviewStrip: {
    width: '100%',
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'stretch',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    alignSelf: 'stretch',
  },
  overviewCol: {
    flex: 1,
    minWidth: 0,
    paddingVertical: Spacing.gutterMd,
    gap: Spacing.gutterXs,
  },
  overviewColFirst: {
    paddingRight: Spacing.gutterSm,
  },
  overviewColMiddle: {
    paddingHorizontal: Spacing.gutterMd,
  },
  overviewColLast: {
    paddingLeft: Spacing.gutterMd,
  },
  overviewLabel: {
    fontFamily: 'dm-sans',
    fontSize: 12,
    lineHeight: 16,
  },
  overviewAmount: {
    width: '100%',
    fontFamily: 'ibm-plex-mono-600',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  overviewDivider: {
    width: 1,
  },
  emptyCard: {
    width: '100%',
    maxWidth: '100%',
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.gutterXl,
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: Spacing.gutterMd,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    maxWidth: '100%',
    fontFamily: 'instrument-serif',
    fontSize: 15,
    lineHeight: 20,
    textAlign: 'center',
  },
  emptyText: {
    maxWidth: '100%',
    fontFamily: 'dm-sans',
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
  },
  emptyButton: {
    maxWidth: '100%',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.gutterLg,
    paddingVertical: Spacing.gutterSm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyButtonText: {
    flexShrink: 1,
    color: ON_PRIMARY,
    fontFamily: 'dm-sans-600',
    fontSize: 14,
    lineHeight: 20,
  },
  panel: {
    width: '100%',
    maxWidth: '100%',
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.gutterLg,
    gap: Spacing.gutterLg,
    alignSelf: 'stretch',
  },
  panelHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.two,
    rowGap: Spacing.one,
  },
  panelTitle: {
    fontFamily: 'instrument-serif',
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.4,
    flexShrink: 1,
  },
  panelMeta: {
    flexShrink: 1,
    fontFamily: 'ibm-plex-mono',
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'right',
  },
  panelEmpty: {
    fontFamily: 'dm-sans',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  donutWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutBox: {
    width: 160,
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: 86,
  },
  donutLabel: {
    fontFamily: 'dm-sans',
    fontSize: 12,
    lineHeight: 16,
  },
  donutTotal: {
    fontFamily: 'ibm-plex-mono-600',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  legend: {
    gap: Spacing.two,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  legendLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: BorderRadius.full,
  },
  legendName: {
    fontFamily: 'dm-sans',
    fontSize: 14,
    lineHeight: 20,
    flexShrink: 1,
  },
  legendPercent: {
    fontFamily: 'ibm-plex-mono',
    fontSize: 12,
    lineHeight: 16,
  },
  legendAmount: {
    flexShrink: 1,
    maxWidth: '52%',
    fontFamily: 'ibm-plex-mono-600',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: -0.2,
    textAlign: 'right',
  },
  trendLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.three,
    rowGap: Spacing.one,
    flexShrink: 1,
  },
  trendLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterXs,
  },
  trendLegendDot: {
    width: 8,
    height: 8,
    borderRadius: BorderRadius.full,
  },
  trendLegendText: {
    fontFamily: 'dm-sans',
    fontSize: 12,
    lineHeight: 16,
  },
  trendGrid: {
    height: 128,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.gutterSm,
    paddingTop: Spacing.gutterSm,
  },
  trendColumn: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.one,
  },
  trendBars: {
    height: 96,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: Spacing.one,
  },
  trendBar: {
    width: 10,
    borderRadius: BorderRadius.sm,
  },
  trendMonth: {
    fontFamily: 'dm-sans',
    fontSize: 12,
    lineHeight: 16,
  },
  trendMonthSelected: {
    fontFamily: 'dm-sans-500',
  },
  emptyCategory: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: Spacing.three,
  },
  categoryList: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  categoryRow: {
    paddingVertical: Spacing.gutterMd,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.gutterMd,
  },
  categoryLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterMd,
  },
  categoryBar: {
    width: 2,
    height: 24,
    flexShrink: 0,
  },
  categoryName: {
    fontFamily: 'dm-sans',
    fontSize: 14,
    lineHeight: 20,
    flexShrink: 1,
  },
  categoryAmount: {
    flexShrink: 1,
    maxWidth: '55%',
    fontFamily: 'ibm-plex-mono-600',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: -0.2,
    textAlign: 'right',
  },
  pressed: {
    opacity: 0.7,
  },
});
