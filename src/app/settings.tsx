import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useSQLiteContext } from 'expo-sqlite';
import {
  ArrowLeft,
  Banknote,
  Check,
  ChevronRight,
  Download,
  Info,
  RefreshCw,
  Sun,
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
  const router = useRouter();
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

      const header = ['ID', 'Date', 'Type', 'Category', 'Description', 'Amount'];
      const lines = rows.map((row) =>
        [
          String(row.id),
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
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to Home"
              hitSlop={4}
              onPress={() => router.navigate('/')}
              style={({ pressed }) => [
                styles.backButton,
                {
                  backgroundColor: theme.surfaceContainer,
                  borderColor: theme.outline,
                },
                pressed && styles.pressed,
              ]}>
              <ArrowLeft size={20} color={theme.onSurface} strokeWidth={2} />
            </Pressable>
            <ThemedText style={styles.title}>Settings</ThemedText>
          </View>

          <View style={styles.mainContent}>
          <View style={styles.section}>
            <ThemedText style={styles.sectionLabel}>Preferences</ThemedText>
            <View
              style={[
                styles.card,
                {
                  backgroundColor: theme.surfaceContainer,
                  borderColor: theme.outline,
                },
              ]}>
              <View style={styles.row}>
                <Banknote size={20} color={theme.onSurfaceVariant} strokeWidth={2} />
                <ThemedText style={styles.rowTitle}>Currency</ThemedText>
                <ThemedText
                  themeColor="onSurfaceVariant"
                  style={styles.rowValue}
                  numberOfLines={2}>
                  Indonesian Rupiah (IDR)
                </ThemedText>
              </View>

              <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />

              <View style={styles.row}>
                <Sun size={20} color={theme.onSurfaceVariant} strokeWidth={2} />
                <ThemedText style={styles.rowTitle}>Theme</ThemedText>
                <ThemedText
                  themeColor="onSurfaceVariant"
                  style={styles.rowValue}
                  numberOfLines={1}>
                  Editorial Ledger
                </ThemedText>
              </View>

              <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />

              <View style={styles.row}>
                <Wallet size={20} color={theme.onSurfaceVariant} strokeWidth={2} />
                <ThemedText style={styles.rowTitle}>Opening Balance</ThemedText>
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
            <ThemedText style={styles.sectionLabel}>Data Management</ThemedText>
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
                  pressed && { backgroundColor: theme.primaryContainer },
                  exporting && styles.disabled,
                ]}>
                {exporting ? (
                  <ActivityIndicator size="small" color={theme.onSurfaceVariant} />
                ) : (
                  <Download size={20} color={theme.onSurfaceVariant} strokeWidth={2} />
                )}
                <ThemedText style={styles.rowTitle}>
                  {exporting ? 'Preparing export…' : 'Export Transactions to CSV'}
                </ThemedText>
                <ChevronRight size={20} color={theme.onSurfaceVariant} strokeWidth={2} />
              </Pressable>

              <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />

              <View style={styles.row}>
                {loadingCount ? (
                  <ActivityIndicator size="small" color={theme.onSurfaceVariant} />
                ) : (
                  <Info size={20} color={theme.onSurfaceVariant} strokeWidth={2} />
                )}
                <ThemedText style={styles.rowTitle}>Stored on this device</ThemedText>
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
                  pressed && { backgroundColor: theme.expenseContainer },
                ]}>
                <Trash2 size={20} color={theme.expense} strokeWidth={2} />
                <ThemedText style={[styles.rowTitle, { color: theme.expense }]}>
                  Clear All Local Data
                </ThemedText>
                <ChevronRight size={20} color={theme.expense} strokeWidth={2} />
              </Pressable>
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
          </View>

          <View style={styles.section}>
            <ThemedText style={styles.sectionLabel}>About</ThemedText>
            <View
              style={[
                styles.card,
                {
                  backgroundColor: theme.surfaceContainer,
                  borderColor: theme.outline,
                },
              ]}>
              <View style={styles.row}>
                <Info size={20} color={theme.onSurfaceVariant} strokeWidth={2} />
                <ThemedText style={styles.rowTitle}>About Duitku</ThemedText>
                <ThemedText
                  themeColor="onSurfaceVariant"
                  style={styles.rowValueSoft}
                  numberOfLines={1}>
                  Personal finance ledger
                </ThemedText>
              </View>

              <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />

              <View style={styles.row}>
                <Tag size={20} color={theme.onSurfaceVariant} strokeWidth={2} />
                <ThemedText style={styles.rowTitle}>Application Version</ThemedText>
                <ThemedText
                  themeColor="onSurfaceVariant"
                  style={styles.rowValueMono}
                  numberOfLines={1}>
                  {APP_VERSION} (MVP)
                </ThemedText>
              </View>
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
    paddingTop: Spacing.gutterLg,
    flexGrow: 1,
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.gutterMd,
  },
  header: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterMd,
  },
  backButton: {
    width: 40,
    height: 40,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  title: {
    flexShrink: 1,
    fontFamily: 'instrument-serif',
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.4,
  },
  mainContent: {
    gap: Spacing.section,
  },
  feedbackCard: {
    width: '100%',
    maxWidth: '100%',
    borderWidth: 1,
    borderRadius: BorderRadius.md,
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
    gap: Spacing.gutterSm,
  },
  sectionLabel: {
    paddingHorizontal: Spacing.gutterXs,
    fontFamily: 'instrument-serif',
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  card: {
    width: '100%',
    maxWidth: '100%',
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
    alignSelf: 'stretch',
  },
  row: {
    width: '100%',
    minHeight: 54,
    paddingHorizontal: Spacing.gutterMd,
    paddingVertical: Spacing.gutterMd,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterMd,
  },
  rowTitle: {
    flex: 1,
    minWidth: 0,
    fontFamily: 'dm-sans',
    fontSize: 14,
    lineHeight: 20,
  },
  rowValue: {
    flexShrink: 1,
    maxWidth: '48%',
    fontFamily: 'dm-sans-500',
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'right',
  },
  rowValueSoft: {
    flexShrink: 1,
    maxWidth: '50%',
    fontFamily: 'dm-sans',
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'right',
  },
  rowValueMono: {
    flexShrink: 1,
    maxWidth: '48%',
    fontFamily: 'ibm-plex-mono-500',
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'right',
  },
  divider: {
    height: 1,
    marginHorizontal: Spacing.gutterMd,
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
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: Spacing.gutterSm,
    rowGap: Spacing.gutterSm,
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
  disabled: {
    opacity: 0.6,
  },
});
