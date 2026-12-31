import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { ReceiptText, RefreshCw, Search, Trash2 } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { BorderRadius, MaxContentWidth, Spacing, formatCurrency } from '@/constants/theme';
import {
  formatTransactionDate,
  getCurrentMonth,
  getMonthRange,
  type MonthSelection,
} from '@/features/home/domain/month-range';
import { CategoryIcon } from '@/features/transactions/components/category-icon';
import { todayDateKey } from '@/features/transactions/components/date-field';
import { MonthSelector } from '@/features/transactions/components/month-selector';
import { getAllCategories } from '@/features/transactions/data/category-repository';
import {
  deleteTransaction,
  getTransactionsInRange,
  type TransactionWithCategory,
} from '@/features/transactions/data/transaction-repository';
import { useBottomContentPadding } from '@/hooks/use-bottom-content-padding';
import { useTheme } from '@/hooks/use-theme';

type TypeFilter = 'all' | 'income' | 'expense';

const ON_PRIMARY = '#F3EFE4';
const ON_PRIMARY_CONTAINER = '#1C1815';

function formatGroupTitle(dateKey: string): string {
  const formatted = formatTransactionDate(dateKey);
  return dateKey === todayDateKey() ? `Today · ${formatted}` : formatted;
}

export default function HistoryScreen() {
  const theme = useTheme();
  const db = useSQLiteContext();
  const router = useRouter();
  const bottomPadding = useBottomContentPadding();

  const [month, setMonth] = useState<MonthSelection>(() => getCurrentMonth());
  const [transactions, setTransactions] = useState<TransactionWithCategory[]>([]);
  const [categoryNames, setCategoryNames] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState<TransactionWithCategory | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      // reloadKey lets the retry control re-run this focus query.
      void reloadKey;
      let active = true;
      const range = getMonthRange(month);

      setLoading(true);
      setError(null);

      Promise.all([
        getTransactionsInRange(db, range.startDate, range.endDate),
        getAllCategories(db),
      ])
        .then(([rows, categories]) => {
          if (!active) return;
          setTransactions(rows);
          const names = Array.from(new Set(categories.map((category) => category.name)));
          names.sort((a, b) => a.localeCompare(b));
          setCategoryNames(names);
        })
        .catch(() => {
          if (!active) return;
          setError('Could not load transactions from the local database.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });

      return () => {
        active = false;
      };
    }, [db, month, reloadKey])
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return transactions.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && item.category_name !== categoryFilter) return false;
      if (query) {
        const haystack = `${item.description ?? ''} ${item.category_name}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [transactions, search, typeFilter, categoryFilter]);

  const groups = useMemo(() => {
    const map = new Map<string, TransactionWithCategory[]>();
    for (const item of filtered) {
      const existing = map.get(item.transaction_date);
      if (existing) {
        existing.push(item);
      } else {
        map.set(item.transaction_date, [item]);
      }
    }
    return Array.from(map.entries()).map(([date, items]) => ({ date, items }));
  }, [filtered]);

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setActionError(null);

    try {
      await deleteTransaction(db, deleteTarget.id);
      setDeleteTarget(null);
      setReloadKey((key) => key + 1);
    } catch (caught) {
      setDeleteTarget(null);
      setActionError(
        caught instanceof Error ? caught.message : 'Could not delete this transaction.'
      );
    } finally {
      setDeleting(false);
    }
  };

  const typeFilters: { value: TypeFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'income', label: 'Income' },
    { value: 'expense', label: 'Expense' },
  ];

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPadding }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.content}>
          <View style={styles.header}>
            <ThemedText style={styles.title}>Transactions</ThemedText>
            <MonthSelector value={month} onChange={setMonth} />
          </View>

          <View style={styles.mainContent}>
          <View style={styles.controls}>
            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: theme.primaryContainer,
                  borderColor: 'transparent',
                },
              ]}>
              <Search
                size={20}
                color={theme.onSurfaceVariant}
                strokeWidth={2}
                style={styles.searchIcon}
              />
              <TextInput
                accessibilityLabel="Search transactions"
                value={search}
                onChangeText={setSearch}
                placeholder="Search transactions..."
                placeholderTextColor={theme.onSurfaceVariant}
                style={[styles.searchInput, { color: theme.onSurface }]}
              />
            </View>

            <View style={styles.typeFilterRow}>
              {typeFilters.map((item) => {
                const active = typeFilter === item.value;
                return (
                  <Pressable
                    key={item.value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setTypeFilter(item.value)}
                    style={({ pressed }) => [
                      styles.typeChip,
                      {
                        backgroundColor: active ? theme.primary : theme.primaryContainer,
                        borderColor: active ? theme.primary : 'transparent',
                      },
                      pressed && styles.pressed,
                    ]}>
                    <ThemedText
                      numberOfLines={1}
                      style={[
                        styles.chipText,
                        { color: active ? ON_PRIMARY : theme.onSurfaceVariant },
                      ]}>
                      {item.label}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>

            <ScrollView
              horizontal
              style={styles.categoryScroll}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryFilterContent}>
              {['all', ...categoryNames].map((name) => {
                const active = categoryFilter === name;
                return (
                  <Pressable
                    key={name}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setCategoryFilter(name)}
                    style={({ pressed }) => [
                      styles.categoryChip,
                      {
                        backgroundColor: active ? theme.primary : theme.primaryContainer,
                        borderColor: active ? theme.primary : 'transparent',
                      },
                      pressed && styles.pressed,
                    ]}>
                    <ThemedText
                      numberOfLines={1}
                      style={[
                        styles.chipText,
                        { color: active ? ON_PRIMARY : theme.onSurfaceVariant },
                      ]}>
                      {name === 'all' ? 'All Categories' : name}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {actionError ? (
            <View
              style={[
                styles.errorBanner,
                { backgroundColor: theme.expenseContainer, borderColor: theme.expense },
              ]}>
              <ThemedText themeColor="expense" style={styles.stateText}>
                {actionError}
              </ThemedText>
            </View>
          ) : null}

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
                Loading transactions…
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
              <ThemedText style={styles.stateTitle}>Transactions unavailable</ThemedText>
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
          ) : groups.length === 0 ? (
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
                <ReceiptText size={24} color={ON_PRIMARY_CONTAINER} strokeWidth={2} />
              </View>
              <View style={styles.emptyCopy}>
                <ThemedText style={styles.emptyTitle}>No transactions found</ThemedText>
                <ThemedText themeColor="onSurfaceVariant" style={styles.emptyText}>
                  Try adjusting your search or filter selection, or add a new transaction.
                </ThemedText>
              </View>
              <Pressable
                accessibilityRole="button"
                hitSlop={4}
                onPress={() => router.push('/add')}
                style={({ pressed }) => [
                  styles.emptyAddButton,
                  {
                    backgroundColor: theme.primary,
                    borderColor: theme.outline,
                  },
                  pressed && styles.pressed,
                ]}>
                <ThemedText style={styles.emptyAddText}>Add Transaction</ThemedText>
              </Pressable>
            </View>
          ) : (
            <View style={styles.groups}>
              {groups.map((group) => (
                <View key={group.date} style={styles.group}>
                  <ThemedText style={styles.groupTitle}>
                    {formatGroupTitle(group.date)}
                  </ThemedText>
                  <View style={[styles.groupList, { borderColor: theme.outlineVariant }]}>
                    {group.items.map((item, index) => {
                      const isIncome = item.type === 'income';
                      const accent = isIncome ? theme.income : theme.expense;
                      const title = item.description?.trim() || item.category_name;

                      return (
                        <View
                          key={item.id}
                          style={[
                            styles.row,
                            index > 0 && {
                              borderTopWidth: 1,
                              borderTopColor: theme.outlineVariant,
                            },
                          ]}>
                          <View style={styles.rowLeft}>
                            <View style={[styles.rowBar, { backgroundColor: accent }]} />
                            <CategoryIcon
                              category={item.category_name}
                              color={theme.onSurfaceVariant}
                            />
                            <View style={styles.rowBody}>
                              <ThemedText style={styles.rowTitle} numberOfLines={1}>
                                {title}
                              </ThemedText>
                              <ThemedText
                                themeColor="onSurfaceVariant"
                                style={styles.rowMeta}
                                numberOfLines={1}>
                                {item.category_name}
                              </ThemedText>
                            </View>
                          </View>
                          <View style={styles.rowRight}>
                            <ThemedText
                              style={[styles.rowAmount, { color: accent }]}
                              numberOfLines={1}
                              adjustsFontSizeToFit>
                              {isIncome ? '+' : '-'} {formatCurrency(item.amount)}
                            </ThemedText>
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={`Delete ${title}`}
                              hitSlop={4}
                              onPress={() => setDeleteTarget(item)}
                              style={({ pressed }) => [
                                styles.deleteButton,
                                pressed && { backgroundColor: theme.expenseContainer },
                              ]}>
                              <Trash2
                                size={18}
                                color={theme.onSurfaceVariant}
                                strokeWidth={2}
                                opacity={0.7}
                              />
                            </Pressable>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </View>
              ))}
            </View>
          )}
          </View>
          </View>
        </ScrollView>
      </SafeAreaView>

      <Modal
        visible={deleteTarget !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}>
        <View style={styles.modalRoot}>
          <Pressable
            accessibilityLabel="Close delete confirmation"
            style={[styles.backdrop, { backgroundColor: 'rgba(17, 16, 14, 0.45)' }]}
            onPress={() => {
              if (!deleting) setDeleteTarget(null);
            }}
          />
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.surfaceContainer,
                borderColor: theme.outline,
              },
            ]}>
            <ThemedText style={styles.modalTitle}>Delete Transaction?</ThemedText>
            <ThemedText themeColor="onSurfaceVariant" style={styles.modalBody}>
              {deleteTarget
                ? `This will permanently remove "${deleteTarget.description?.trim() || deleteTarget.category_name} (${deleteTarget.type === 'income' ? '+' : '-'} ${formatCurrency(deleteTarget.amount)})" from your history.`
                : ''}
            </ThemedText>
            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                disabled={deleting}
                onPress={() => setDeleteTarget(null)}
                style={({ pressed }) => [
                  styles.modalCancel,
                  {
                    backgroundColor: theme.surfaceContainer,
                    borderColor: theme.outline,
                  },
                  pressed && styles.pressed,
                ]}>
                <ThemedText style={styles.modalButtonText}>Cancel</ThemedText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={deleting}
                onPress={confirmDelete}
                style={({ pressed }) => [
                  styles.modalDelete,
                  { backgroundColor: theme.expense },
                  (pressed || deleting) && styles.pressed,
                ]}>
                <ThemedText style={[styles.modalButtonText, { color: ON_PRIMARY }]}>
                  {deleting ? 'Deleting…' : 'Delete'}
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  controls: {
    gap: Spacing.gutterLg,
  },
  searchBox: {
    minHeight: 54,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
  },
  searchIcon: {
    position: 'absolute',
    left: Spacing.gutterMd,
  },
  searchInput: {
    paddingLeft: 40,
    paddingRight: Spacing.gutterMd,
    paddingVertical: Spacing.gutterMd,
    fontFamily: 'dm-sans',
    fontSize: 14,
    lineHeight: 20,
  },
  typeFilterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.gutterSm,
    rowGap: Spacing.gutterSm,
  },
  typeChip: {
    minHeight: 34,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.gutterMd,
    paddingVertical: Spacing.gutterSm,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  categoryScroll: {
    width: '100%',
    flexGrow: 0,
  },
  categoryFilterContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterSm,
    paddingVertical: Spacing.gutterXs,
  },
  categoryChip: {
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.gutterMd,
    paddingVertical: Spacing.gutterXs,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  chipText: {
    fontFamily: 'dm-sans-500',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
  },
  errorBanner: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.three,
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
  emptyCopy: {
    width: '100%',
    alignItems: 'center',
    gap: Spacing.one,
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
  emptyAddButton: {
    maxWidth: '100%',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.gutterLg,
    paddingVertical: Spacing.gutterSm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyAddText: {
    flexShrink: 1,
    color: ON_PRIMARY,
    fontFamily: 'dm-sans-600',
    fontSize: 14,
    lineHeight: 20,
  },
  groups: {
    gap: Spacing.gutterLg,
  },
  group: {
    gap: Spacing.gutterSm,
  },
  groupTitle: {
    fontFamily: 'instrument-serif',
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  groupList: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  row: {
    paddingVertical: Spacing.gutterMd,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.gutterMd,
  },
  rowLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterMd,
  },
  rowBar: {
    width: 2,
    height: 24,
    flexShrink: 0,
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitle: {
    fontFamily: 'dm-sans-600',
    fontSize: 15,
    lineHeight: 20,
  },
  rowMeta: {
    fontFamily: 'dm-sans',
    fontSize: 12,
    lineHeight: 16,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.gutterSm,
    flexShrink: 1,
    minWidth: 0,
    maxWidth: '58%',
  },
  rowAmount: {
    flexShrink: 1,
    minWidth: 0,
    fontFamily: 'ibm-plex-mono-600',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: -0.2,
    textAlign: 'right',
  },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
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
  modalCard: {
    width: '100%',
    maxWidth: 320,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.gutterXl,
  },
  modalTitle: {
    fontFamily: 'instrument-serif',
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.15,
    marginBottom: Spacing.gutterSm,
  },
  modalBody: {
    fontFamily: 'dm-sans',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: Spacing.gutterXl,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.gutterSm,
  },
  modalCancel: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.gutterLg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDelete: {
    minHeight: 44,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.gutterLg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalButtonText: {
    fontFamily: 'dm-sans-600',
    fontSize: 14,
    lineHeight: 20,
  },
  pressed: {
    opacity: 0.7,
  },
});
