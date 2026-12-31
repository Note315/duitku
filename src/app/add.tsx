import { ArrowLeft, Check, RefreshCw, X } from 'lucide-react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm, type Resolver } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';

import { ThemedText } from '@/components/themed-text';
import {
  BorderRadius,
  MaxContentWidth,
  Spacing,
  formatCurrency,
} from '@/constants/theme';
import type { CategoryRow, TransactionType } from '@/core/database/types';
import { DateField, todayDateKey } from '@/features/transactions/components/date-field';
import { CategoryIcon } from '@/features/transactions/components/category-icon';
import { getCategoriesByType } from '@/features/transactions/data/category-repository';
import { insertTransaction } from '@/features/transactions/data/transaction-repository';
import { useTheme } from '@/hooks/use-theme';

const ON_PRIMARY = '#F3EFE4';
const ON_PRIMARY_CONTAINER = '#1C1815';

const transactionSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount: z
    .string()
    .trim()
    .min(1, 'Amount is required.')
    .regex(/^\d+$/, 'Enter a valid amount.')
    .refine((value) => Number(value) > 0, 'Amount must be greater than zero.'),
  categoryId: z.string().min(1, 'Choose a category.'),
  description: z.string().trim().max(200, 'Description must be 200 characters or fewer.'),
  transactionDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a valid transaction date.'),
});

type FormValues = z.infer<typeof transactionSchema>;

function createDefaultValues(): FormValues {
  return {
    type: 'expense',
    amount: '',
    categoryId: '',
    description: '',
    transactionDate: todayDateKey(),
  };
}

const formResolver: Resolver<FormValues> = async (values) => {
  const parsed = transactionSchema.safeParse(values);
  if (parsed.success) {
    return { values: parsed.data, errors: {} };
  }

  const errors: Record<string, { type: string; message: string }> = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0] ?? 'root');
    if (!errors[key]) {
      errors[key] = { type: issue.code, message: issue.message };
    }
  }
  return { values: {}, errors: errors as never };
};

function formatAmountInput(digits: string): string {
  if (!digits) return '';
  return Number(digits).toLocaleString('id-ID');
}

export default function AddTransactionScreen() {
  const theme = useTheme();
  const db = useSQLiteContext();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [feedback, setFeedback] = useState<{
    kind: 'success' | 'error';
    title: string;
    message: string;
  } | null>(null);
  const submitLock = useRef(false);

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: formResolver,
    defaultValues: createDefaultValues(),
  });

  const selectedType = watch('type');

  useEffect(() => {
    let active = true;
    setCategoriesLoading(true);
    setCategoriesError(null);

    getCategoriesByType(db, selectedType)
      .then((rows) => {
        if (active) setCategories(rows);
      })
      .catch(() => {
        if (active) {
          setCategories([]);
          setCategoriesError('Could not load categories from the database.');
        }
      })
      .finally(() => {
        if (active) setCategoriesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [db, selectedType, reloadKey]);

  const selectType = (type: TransactionType) => {
    if (type === selectedType) return;
    setValue('type', type, { shouldValidate: true });
    setValue('categoryId', '', { shouldValidate: false });
    setFeedback(null);
  };

  const onSubmit = async (values: FormValues) => {
    if (submitLock.current) return;
    submitLock.current = true;

    try {
      const amount = Number(values.amount);
      const categoryId = Number(values.categoryId);
      const category = categories.find((item) => String(item.id) === values.categoryId);
      if (!category || category.type !== values.type) {
        throw new Error('Selected category does not match the transaction type.');
      }

      await insertTransaction(db, {
        type: values.type,
        amount,
        category_id: categoryId,
        description: values.description.trim() || null,
        transaction_date: values.transactionDate,
      });

      const message = `${values.type === 'income' ? 'Income' : 'Expense'} of ${formatCurrency(amount)} saved for ${category.name} on ${values.transactionDate}.`;
      reset(createDefaultValues());
      setFeedback({ kind: 'success', title: 'Transaction saved', message });
    } catch (error) {
      setFeedback({
        kind: 'error',
        title: 'Could not save transaction',
        message: error instanceof Error ? error.message : 'Please try again.',
      });
    } finally {
      submitLock.current = false;
    }
  };

  const isIncome = selectedType === 'income';
  const accent = isIncome ? theme.income : theme.expense;

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: insets.bottom + Spacing.gutterXl },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.content}>
            <View style={styles.header}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back to Home"
                hitSlop={4}
                onPress={() => router.push('/')}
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
              <ThemedText style={styles.title}>Add Transaction</ThemedText>
            </View>

            <View style={styles.formBody}>
            <View
              style={[
                styles.segment,
                {
                  backgroundColor: theme.primaryContainer,
                  borderColor: theme.outline,
                },
              ]}>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: !isIncome }}
                onPress={() => selectType('expense')}
                style={[
                  styles.segmentButton,
                  !isIncome && {
                    backgroundColor: theme.primary,
                    borderColor: theme.primary,
                  },
                ]}>
                <ThemedText
                  style={[
                    styles.segmentText,
                    { color: !isIncome ? ON_PRIMARY : ON_PRIMARY_CONTAINER },
                  ]}>
                  Expense
                </ThemedText>
              </Pressable>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: isIncome }}
                onPress={() => selectType('income')}
                style={[
                  styles.segmentButton,
                  isIncome && {
                    backgroundColor: theme.primary,
                    borderColor: theme.primary,
                  },
                ]}>
                <ThemedText
                  style={[
                    styles.segmentText,
                    { color: isIncome ? ON_PRIMARY : ON_PRIMARY_CONTAINER },
                  ]}>
                  Income
                </ThemedText>
              </Pressable>
            </View>

            <View
              style={[
                styles.amountCard,
                {
                  backgroundColor: theme.surfaceContainer,
                  borderColor: errors.amount ? theme.expense : theme.outline,
                },
              ]}>
              <ThemedText themeColor="onSurfaceVariant" style={styles.amountLabel}>
                Amount
              </ThemedText>
              <View style={styles.amountRow}>
                <ThemedText style={[styles.currencyPrefix, { color: accent }]}>Rp</ThemedText>
                <Controller
                  control={control}
                  name="amount"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <TextInput
                      accessibilityLabel="Amount in Rupiah"
                      value={formatAmountInput(value)}
                      onChangeText={(text) => {
                        onChange(text.replace(/\D/g, '').slice(0, 15));
                        setFeedback(null);
                      }}
                      onBlur={onBlur}
                      keyboardType="number-pad"
                      placeholder="0"
                      placeholderTextColor={theme.onSurfaceVariant}
                      style={[styles.amountInput, { color: theme.onSurface }]}
                      maxLength={21}
                    />
                  )}
                />
              </View>
            </View>
            {errors.amount ? (
              <ThemedText themeColor="expense" style={[styles.error, styles.errorTight]}>
                {errors.amount.message}
              </ThemedText>
            ) : null}

            <View style={[styles.section, styles.categorySection]}>
              <ThemedText style={styles.fieldLabel}>Category</ThemedText>
              {categoriesLoading ? (
                <ThemedText themeColor="onSurfaceVariant" style={styles.helper}>
                  Loading categories…
                </ThemedText>
              ) : categoriesError ? (
                <View
                  style={[
                    styles.errorCard,
                    { backgroundColor: theme.expenseContainer, borderColor: theme.expense },
                  ]}>
                  <ThemedText themeColor="expense" style={styles.helper}>
                    {categoriesError}
                  </ThemedText>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setReloadKey((key) => key + 1)}
                    style={[styles.retryButton, { borderColor: theme.expense }]}>
                    <RefreshCw size={14} color={theme.expense} />
                    <ThemedText themeColor="expense" style={styles.retryText}>
                      Retry
                    </ThemedText>
                  </Pressable>
                </View>
              ) : (
                <Controller
                  control={control}
                  name="categoryId"
                  render={({ field: { value, onChange } }) => (
                    <View style={styles.categoryGrid}>
                      {categories.map((category) => {
                        const isSelected = String(category.id) === value;
                        return (
                          <Pressable
                            key={category.id}
                            accessibilityRole="button"
                            accessibilityLabel={category.name}
                            accessibilityState={{ selected: isSelected }}
                            onPress={() => {
                              onChange(String(category.id));
                              setFeedback(null);
                            }}
                            style={({ pressed }) => [
                              styles.categoryItem,
                              pressed && styles.pressed,
                            ]}>
                            <View
                              style={[
                                styles.categoryCircle,
                                {
                                  backgroundColor: isSelected
                                    ? theme.primary
                                    : theme.surfaceContainer,
                                  borderColor: isSelected ? theme.primary : theme.outline,
                                },
                              ]}>
                              <CategoryIcon
                                category={category.name}
                                color={isSelected ? ON_PRIMARY : theme.onSurfaceVariant}
                              />
                            </View>
                            <ThemedText
                              themeColor="onSurfaceVariant"
                              style={[
                                styles.categoryLabel,
                                isSelected && { color: theme.onSurface },
                              ]}
                              numberOfLines={1}
                              adjustsFontSizeToFit>
                              {category.name}
                            </ThemedText>
                          </Pressable>
                        );
                      })}
                      {categories.length === 0 && (
                        <ThemedText themeColor="onSurfaceVariant" style={styles.helper}>
                          No categories available for this type.
                        </ThemedText>
                      )}
                    </View>
                  )}
                />
              )}
              {errors.categoryId ? (
                <ThemedText themeColor="expense" style={styles.error}>
                  {errors.categoryId.message}
                </ThemedText>
              ) : null}
            </View>

            <View style={styles.section}>
              <ThemedText style={styles.fieldLabel}>Note (Optional)</ThemedText>
              <Controller
                control={control}
                name="description"
                render={({ field: { value, onChange, onBlur } }) => (
                  <TextInput
                    accessibilityLabel="Description"
                    value={value}
                    onChangeText={(text) => {
                      onChange(text);
                      setFeedback(null);
                    }}
                    onBlur={onBlur}
                    placeholder="Add a note"
                    placeholderTextColor={theme.onSurfaceVariant}
                    maxLength={200}
                    style={[
                      styles.noteInput,
                      {
                        backgroundColor: theme.surfaceContainer,
                        borderColor: errors.description ? theme.expense : theme.outline,
                        color: theme.onSurface,
                      },
                    ]}
                  />
                )}
              />
              {errors.description ? (
                <ThemedText themeColor="expense" style={styles.error}>
                  {errors.description.message}
                </ThemedText>
              ) : (
                <ThemedText themeColor="onSurfaceVariant" style={styles.hint}>
                  Uses the selected category name if left blank
                </ThemedText>
              )}
            </View>

            <View style={styles.section}>
              <ThemedText style={styles.fieldLabel}>Date</ThemedText>
              <Controller
                control={control}
                name="transactionDate"
                render={({ field: { value, onChange } }) => (
                  <DateField
                    value={value}
                    onChange={(next) => {
                      onChange(next);
                      setFeedback(null);
                    }}
                    error={errors.transactionDate?.message}
                  />
                )}
              />
            </View>

            {feedback ? (
              <View
                style={[
                  styles.resultCard,
                  {
                    backgroundColor:
                      feedback.kind === 'success'
                        ? theme.incomeContainer
                        : theme.expenseContainer,
                    borderColor: feedback.kind === 'success' ? theme.income : theme.expense,
                  },
                ]}>
                <View style={styles.resultHeader}>
                  {feedback.kind === 'success' ? (
                    <Check size={18} color={theme.income} strokeWidth={2.6} />
                  ) : (
                    <X size={18} color={theme.expense} strokeWidth={2.6} />
                  )}
                  <ThemedText
                    themeColor={feedback.kind === 'success' ? 'income' : 'expense'}
                    style={styles.resultTitle}>
                    {feedback.title}
                  </ThemedText>
                </View>
                <ThemedText themeColor="onSurface" style={styles.resultText}>
                  {feedback.message}
                </ThemedText>
              </View>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Save Transaction"
              disabled={isSubmitting}
              onPress={() => handleSubmit(onSubmit)()}
              style={({ pressed }) => [
                styles.saveButton,
                {
                  backgroundColor: pressed ? theme.primaryHover : theme.primary,
                  opacity: isSubmitting ? 0.6 : 1,
                },
              ]}>
              <ThemedText style={styles.saveButtonText}>
                {isSubmitting ? 'Saving…' : 'Save Transaction'}
              </ThemedText>
            </Pressable>
            </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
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
  formBody: {
    width: '100%',
    gap: Spacing.section,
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
  },
  title: {
    flexShrink: 1,
    fontFamily: 'instrument-serif',
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.4,
  },
  segment: {
    flexDirection: 'row',
    padding: Spacing.gutterXs,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    gap: 0,
  },
  segmentButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.gutterSm,
  },
  segmentText: {
    fontFamily: 'dm-sans-600',
    fontSize: 14,
    lineHeight: 20,
  },
  amountCard: {
    width: '100%',
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.gutterLg,
    gap: Spacing.gutterXs,
  },
  amountLabel: {
    fontFamily: 'instrument-serif',
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  amountRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterSm,
  },
  currencyPrefix: {
    fontFamily: 'ibm-plex-mono-600',
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.5,
  },
  amountInput: {
    flex: 1,
    minWidth: 0,
    fontFamily: 'ibm-plex-mono-600',
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.5,
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  section: {
    width: '100%',
    gap: Spacing.gutterXs,
  },
  categorySection: {
    gap: Spacing.gutterSm,
  },
  fieldLabel: {
    fontFamily: 'dm-sans-500',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
  },
  categoryGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    rowGap: Spacing.gutterSm,
  },
  categoryItem: {
    width: '20%',
    alignItems: 'center',
    gap: Spacing.gutterXs,
    paddingVertical: Spacing.half,
    paddingHorizontal: Spacing.half,
  },
  categoryCircle: {
    width: 48,
    height: 48,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryLabel: {
    fontFamily: 'dm-sans-500',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  noteInput: {
    width: '100%',
    minHeight: 54,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.gutterMd,
    paddingVertical: Spacing.gutterMd,
    fontFamily: 'dm-sans',
    fontSize: 14,
    lineHeight: 20,
  },
  hint: {
    fontFamily: 'dm-sans',
    fontSize: 12,
    lineHeight: 16,
  },
  helper: {
    fontFamily: 'dm-sans',
    fontSize: 13,
    lineHeight: 18,
  },
  error: {
    fontFamily: 'dm-sans',
    fontSize: 12,
    lineHeight: 16,
  },
  errorTight: {
    marginTop: -Spacing.three,
  },
  errorCard: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.three,
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  retryButton: {
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  retryText: {
    fontFamily: 'dm-sans-600',
    fontSize: 12,
    lineHeight: 16,
  },
  resultCard: {
    width: '100%',
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  resultTitle: {
    fontFamily: 'dm-sans-600',
    fontSize: 14,
    lineHeight: 20,
  },
  resultText: {
    fontFamily: 'dm-sans',
    fontSize: 13,
    lineHeight: 19,
  },
  saveButton: {
    width: '100%',
    minHeight: 54,
    marginTop: Spacing.gutterSm,
    paddingHorizontal: Spacing.gutterXl,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: ON_PRIMARY_CONTAINER,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: ON_PRIMARY_CONTAINER,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  saveButtonText: {
    color: ON_PRIMARY,
    fontFamily: 'dm-sans-600',
    fontSize: 14,
    lineHeight: 20,
  },
  pressed: {
    opacity: 0.7,
  },
});
