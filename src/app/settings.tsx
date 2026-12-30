import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import { useFocusEffect } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useSQLiteContext } from 'expo-sqlite';
import {
  Check,
  Download,
  Info,
  Moon,
  RefreshCw,
  Tag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react-native';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { BorderRadius, MaxContentWidth, Spacing } from '@/constants/theme';
import { todayDateKey } from '@/features/transactions/components/date-field';
import {
  clearAllTransactions,
  getAllTransactions,
} from '@/features/transactions/data/transaction-repository';
import { useBottomContentPadding } from '@/hooks/use-bottom-content-padding';
import { useTheme } from '@/hooks/use-theme';

const ON_PRIMARY = '#F3EFE4';
const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

type Feedback = {
  kind: 'success' | 'error';
  message: string;
};

export default function SettingsScreen() {
  const theme = useTheme();
  const db = useSQLiteContext();
  const bottomPadding = useBottomContentPadding();

  const [transactionCount, setTransactionCount] = useState<number | null>(null);
  const [loadingCount, setLoadingCount] = useState(true);
  const [countError, setCountError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  useFocusEffect(
    useCallback(() => {
      // reloadKey lets the retry control re-run this focus query.
      void reloadKey;
      let active = true;
      setLoadingCount(true);
      setCountError(false);

      getAllTransactions(db)
        .then((rows) => {
          if (active) setTransactionCount(rows.length);
        })
        .catch(() => {
          if (!active) return;
          setCountError(true);
          setTransactionCount(null);
        })
        .finally(() => {
          if (active) setLoadingCount(false);
        });

      return () => {
        active = false;
      };
    }, [db, reloadKey])
  );

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    setFeedback(null);

    try {
      const rows = await getAllTransactions(db);
      if (rows.length === 0) {
        setFeedback({ kind: 'error', message: 'There are no transactions to export yet.' });
        return;
      }

      const header = ['Date', 'Type', 'Category', 'Description', 'Amount'];
      const lines = rows.map((row) =>
        [
          row.transaction_date,
          row.type,
          row.category_name,
          row.description ?? '',
          String(row.amount),
        ].map(csvEscape)
      );
      const csv = [header.map(csvEscape).join(','), ...lines.map((line) => line.join(','))].join(
        '\r\n'
      );

      const file = new File(Paths.cache, `duitku-transactions-${todayDateKey()}.csv`);
      file.create({ overwrite: true });
      await file.write(`\uFEFF${csv}`);

      const sharingAvailable = await Sharing.isAvailableAsync();
      if (!sharingAvailable) {
        setFeedback({
          kind: 'error',
          message: 'Sharing is not available on this device.',
        });
        return;
      }

      await Sharing.shareAsync(file.uri, {
        mimeType: 'text/csv',
        dialogTitle: 'Export Duitku transactions',
        UTI: 'public.comma-separated-values-text',
      });
      setFeedback({
        kind: 'success',
        message: `Exported ${rows.length} transaction${rows.length === 1 ? '' : 's'} as CSV.`,
      });
    } catch (caught) {
      setFeedback({
        kind: 'error',
        message: caught instanceof Error ? caught.message : 'Could not export your transactions.',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleClearAll = async () => {
    if (clearing) return;
    setClearing(true);

    try {
      const deleted = await clearAllTransactions(db);
      setConfirmClear(false);
      setTransactionCount(0);
      setFeedback({
        kind: 'success',
        message:
          deleted > 0
            ? `Cleared ${deleted} transaction${deleted === 1 ? '' : 's'} from this device.`
            : 'Your journal was already empty.',
      });
    } catch (caught) {
      setConfirmClear(false);
      setFeedback({
        kind: 'error',
        message: caught instanceof Error ? caught.message : 'Could not clear your transactions.',
      });
    } finally {
      setClearing(false);
    }
  };

  const storedLabel =
    loadingCount
      ? 'Loading…'
      : countError
        ? 'Unavailable'
        : `${transactionCount ?? 0} transaction${(transactionCount ?? 0) === 1 ? '' : 's'}`;

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPadding }]}
          showsVerticalScrollIndicator={false}>
          <View style={styles.content}>
          <View style={styles.header}>
            <ThemedText style={styles.title}>Settings</ThemedText>
            <ThemedText themeColor="onSurfaceVariant" style={styles.subtitle}>
              Preferences, data, and about Duitku.
            </ThemedText>
          </View>

          {feedback ? (
            <View
              style={[
                styles.feedbackCard,
                {
                  backgroundColor:
                    feedback.kind === 'success' ? theme.incomeContainer : theme.expenseContainer,
                  borderColor: feedback.kind === 'success' ? theme.income : theme.expense,
                },
              ]}>
              <View style={styles.feedbackHeader}>
                {feedback.kind === 'success' ? (
                  <Check size={16} color={theme.income} strokeWidth={2.6} />
                ) : (
                  <X size={16} color={theme.expense} strokeWidth={2.6} />
                )}
                <ThemedText
                  themeColor={feedback.kind === 'success' ? 'income' : 'expense'}
                  style={styles.feedbackText}>
                  {feedback.message}
                </ThemedText>
              </View>
            </View>
          ) : null}

          <View style={styles.section}>
            <ThemedText
              themeColor="onSurfaceVariant"
              style={styles.sectionLabel}>
              PREFERENCES
            </ThemedText>
            <View
              style={[
                styles.card,
                {
                  backgroundColor: theme.surfaceContainer,
                  borderColor: theme.outline,
                },
              ]}>
              <View style={styles.row}>
                <View style={[styles.iconBox, { backgroundColor: theme.primaryContainer }]}>
                  <Moon size={18} color="#1C1815" strokeWidth={2} />
                </View>
                <View style={styles.rowBody}>
                  <ThemedText style={styles.rowTitle}>Appearance</ThemedText>
                  <ThemedText themeColor="onSurfaceVariant" style={styles.rowMeta}>
                    Follows your device light or dark theme
                  </ThemedText>
                </View>
                <ThemedText
                  themeColor="onSurfaceVariant"
                  style={styles.rowValue}
                  numberOfLines={1}>
                  System
                </ThemedText>
              </View>

              <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />

              <View style={styles.row}>
                <View style={[styles.iconBox, { backgroundColor: theme.primaryContainer }]}>
                  <Tag size={18} color="#1C1815" strokeWidth={2} />
                </View>
                <View style={styles.rowBody}>
                  <ThemedText style={styles.rowTitle}>Currency</ThemedText>
                  <ThemedText themeColor="onSurfaceVariant" style={styles.rowMeta}>
                    Amounts are formatted as Indonesian Rupiah
                  </ThemedText>
                </View>
                <ThemedText
                  themeColor="onSurfaceVariant"
                  style={styles.rowValue}
                  numberOfLines={1}>
                  IDR
                </ThemedText>
              </View>

              <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />

              <View style={styles.row}>
                <View style={[styles.iconBox, { backgroundColor: theme.primaryContainer }]}>
                  <Wallet size={18} color="#1C1815" strokeWidth={2} />
                </View>
                <View style={styles.rowBody}>
                  <ThemedText style={styles.rowTitle}>Opening balance</ThemedText>
                  <ThemedText themeColor="onSurfaceVariant" style={styles.rowMeta}>
                    Starting point for your current balance
                  </ThemedText>
                </View>
                <ThemedText
                  themeColor="onSurfaceVariant"
                  style={styles.rowValue}
                  numberOfLines={1}>
                  Rp 0
                </ThemedText>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <ThemedText
              themeColor="onSurfaceVariant"
              style={styles.sectionLabel}>
              DATA MANAGEMENT
            </ThemedText>
            <View
              style={[
                styles.card,
                {
                  backgroundColor: theme.surfaceContainer,
                  borderColor: theme.outline,
                },
              ]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Export transactions as CSV"
                disabled={exporting}
                onPress={handleExport}
                style={({ pressed }) => [
                  styles.row,
                  styles.rowPressable,
                  pressed && styles.pressed,
                  exporting && styles.disabled,
                ]}>
                <View style={[styles.iconBox, { backgroundColor: theme.primaryContainer }]}>
                  {exporting ? (
                    <ActivityIndicator size="small" color="#1C1815" />
                  ) : (
                    <Download size={18} color="#1C1815" strokeWidth={2} />
                  )}
                </View>
                <View style={styles.rowBody}>
                  <ThemedText style={styles.rowTitle}>
                    {exporting ? 'Preparing export…' : 'Export CSV'}
                  </ThemedText>
                  <ThemedText themeColor="onSurfaceVariant" style={styles.rowMeta}>
                    Share all transactions as a spreadsheet file
                  </ThemedText>
                </View>
              </Pressable>

              <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />

              <View style={styles.row}>
                <View style={[styles.iconBox, { backgroundColor: theme.primaryContainer }]}>
                  {loadingCount ? (
                    <ActivityIndicator size="small" color="#1C1815" />
                  ) : (
                    <Info size={18} color="#1C1815" strokeWidth={2} />
                  )}
                </View>
                <View style={styles.rowBody}>
                  <ThemedText style={styles.rowTitle}>Stored on this device</ThemedText>
                  <ThemedText themeColor="onSurfaceVariant" style={styles.rowMeta}>
                    Local SQLite journal, never uploaded
                  </ThemedText>
                </View>
                {countError ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Retry loading transaction count"
                    onPress={() => setReloadKey((key) => key + 1)}
                    style={({ pressed }) => pressed && styles.pressed}>
                    <RefreshCw size={16} color={theme.expense} />
                  </Pressable>
                ) : (
                  <ThemedText
                  themeColor="onSurfaceVariant"
                  style={styles.rowValue}
                  numberOfLines={1}>
                    {storedLabel}
                  </ThemedText>
                )}
              </View>

              <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear all data"
                onPress={() => {
                  setFeedback(null);
                  setConfirmClear(true);
                }}
                style={({ pressed }) => [
                  styles.row,
                  styles.rowPressable,
                  pressed && styles.pressed,
                ]}>
                <View style={[styles.iconBox, { backgroundColor: theme.expenseContainer }]}>
                  <Trash2 size={18} color={theme.expense} strokeWidth={2} />
                </View>
                <View style={styles.rowBody}>
                  <ThemedText style={[styles.rowTitle, { color: theme.expense }]}>
                    Clear All Data
                  </ThemedText>
                  <ThemedText themeColor="onSurfaceVariant" style={styles.rowMeta}>
                    Permanently delete every transaction
                  </ThemedText>
                </View>
              </Pressable>
            </View>
          </View>

          <View style={styles.section}>
            <ThemedText
              themeColor="onSurfaceVariant"
              style={styles.sectionLabel}>
              ABOUT
            </ThemedText>
            <View
              style={[
                styles.aboutCard,
                {
                  backgroundColor: theme.primary,
                  borderColor: theme.outline,
                },
              ]}>
              <ThemedText style={styles.brandTitle}>Duitku Journal</ThemedText>
              <ThemedText style={styles.brandBody}>
                A calm, editorial finance journal for tracking income and expenses privately on
                your device.
              </ThemedText>
              <View style={styles.aboutFooter}>
                <ThemedText style={styles.aboutMeta}>Version {APP_VERSION}</ThemedText>
                <ThemedText style={styles.aboutMeta}>Warm Editorial Finance</ThemedText>
              </View>
            </View>
          </View>
          </View>
        </ScrollView>
      </SafeAreaView>

      <Modal
        visible={confirmClear}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (!clearing) setConfirmClear(false);
        }}>
        <View style={styles.modalRoot}>
          <Pressable
            accessibilityLabel="Close clear data confirmation"
            style={[styles.backdrop, { backgroundColor: 'rgba(17, 16, 14, 0.45)' }]}
            onPress={() => {
              if (!clearing) setConfirmClear(false);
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
            <ThemedText style={styles.modalTitle}>Clear All Data?</ThemedText>
            <ThemedText themeColor="onSurfaceVariant" style={styles.modalBody}>
              This permanently deletes{' '}
              {transactionCount && transactionCount > 0
                ? `all ${transactionCount} transaction${transactionCount === 1 ? '' : 's'}`
                : 'all transactions'}{' '}
              from your local journal. Categories and settings are kept. This action cannot be
              undone.
            </ThemedText>
            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                disabled={clearing}
                onPress={() => setConfirmClear(false)}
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
                disabled={clearing}
                onPress={handleClearAll}
                style={({ pressed }) => [
                  styles.modalDelete,
                  { backgroundColor: theme.expense },
                  (pressed || clearing) && styles.pressed,
                ]}>
                <ThemedText style={[styles.modalButtonText, { color: ON_PRIMARY }]}>
                  {clearing ? 'Clearing…' : 'Clear Data'}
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
    paddingTop: Spacing.three,
    flexGrow: 1,
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.four,
  },
  header: {
    width: '100%',
    gap: Spacing.one,
  },
  title: {
    fontFamily: 'instrument-serif',
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontFamily: 'dm-sans',
    fontSize: 13,
    lineHeight: 19,
  },
  feedbackCard: {
    width: '100%',
    maxWidth: '100%',
    borderWidth: 1,
    borderRadius: BorderRadius.xl,
    padding: Spacing.three,
    alignSelf: 'stretch',
  },
  feedbackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  feedbackText: {
    flex: 1,
    fontFamily: 'dm-sans-500',
    fontSize: 13,
    lineHeight: 18,
  },
  section: {
    width: '100%',
    gap: Spacing.two,
  },
  sectionLabel: {
    fontFamily: 'dm-sans-600',
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 1.4,
  },
  card: {
    width: '100%',
    maxWidth: '100%',
    borderWidth: 1,
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
    alignSelf: 'stretch',
  },
  row: {
    width: '100%',
    minHeight: 64,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  rowPressable: {
    width: '100%',
    minHeight: 64,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitle: {
    fontFamily: 'dm-sans-600',
    fontSize: 14,
    lineHeight: 20,
  },
  rowMeta: {
    fontFamily: 'dm-sans',
    fontSize: 12,
    lineHeight: 16,
  },
  rowValue: {
    flexShrink: 1,
    maxWidth: '36%',
    fontFamily: 'ibm-plex-mono',
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'right',
  },
  divider: {
    height: 1,
    marginHorizontal: Spacing.three,
  },
  aboutCard: {
    width: '100%',
    maxWidth: '100%',
    borderWidth: 1,
    borderRadius: BorderRadius.xl,
    padding: Spacing.four,
    gap: Spacing.two,
    alignSelf: 'stretch',
  },
  brandTitle: {
    color: ON_PRIMARY,
    fontFamily: 'instrument-serif',
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  brandBody: {
    color: ON_PRIMARY,
    opacity: 0.86,
    fontFamily: 'dm-sans',
    fontSize: 13,
    lineHeight: 19,
  },
  aboutFooter: {
    marginTop: Spacing.two,
    paddingTop: Spacing.two,
    borderTopWidth: 1,
    borderTopColor: 'rgba(243, 239, 228, 0.25)',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    rowGap: Spacing.one,
  },
  aboutMeta: {
    color: ON_PRIMARY,
    opacity: 0.75,
    fontFamily: 'ibm-plex-mono',
    fontSize: 11,
    lineHeight: 15,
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
    maxWidth: 340,
    borderWidth: 1,
    borderRadius: BorderRadius.xl,
    padding: Spacing.four,
    gap: Spacing.two,
  },
  modalTitle: {
    fontFamily: 'instrument-serif',
    fontSize: 20,
    lineHeight: 24,
  },
  modalBody: {
    fontFamily: 'dm-sans',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: Spacing.three,
  },
  modalActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: Spacing.two,
    rowGap: Spacing.two,
  },
  modalCancel: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDelete: {
    minHeight: 44,
    borderRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.three,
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
  disabled: {
    opacity: 0.6,
  },
});
