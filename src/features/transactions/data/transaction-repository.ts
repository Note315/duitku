import type { SQLiteDatabase } from 'expo-sqlite';

import type {
  InsertTransaction,
  TransactionRow,
  TransactionType,
} from '@/core/database/types';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export interface BalanceSummary {
  openingBalance: number;
  totalIncome: number;
  totalExpenses: number;
  currentBalance: number;
}

export interface TransactionTotals {
  income: number;
  expenses: number;
  netCashFlow: number;
}

export interface TransactionWithCategory extends TransactionRow {
  category_name: string;
}

function assertDateRange(startDate: string, endDate: string) {
  if (!DATE_PATTERN.test(startDate) || !DATE_PATTERN.test(endDate)) {
    throw new Error('Date range must use YYYY-MM-DD format.');
  }
  if (startDate >= endDate) {
    throw new Error('Date range start must be before its end.');
  }
}

function assertValidTransaction(input: InsertTransaction) {
  if (input.type !== 'income' && input.type !== 'expense') {
    throw new Error('Invalid transaction type.');
  }
  if (!Number.isInteger(input.amount) || input.amount <= 0) {
    throw new Error('Amount must be a positive whole number.');
  }
  if (!Number.isInteger(input.category_id) || input.category_id <= 0) {
    throw new Error('Category is required.');
  }
  if (!DATE_PATTERN.test(input.transaction_date)) {
    throw new Error('Transaction date must use YYYY-MM-DD format.');
  }
}

export async function insertTransaction(
  db: SQLiteDatabase,
  input: InsertTransaction
): Promise<number> {
  assertValidTransaction(input);

  // The composite foreign key (category_id, type) enforces this too, but
  // checking first returns a clear, user-facing error from the screen.
  const category = await db.getFirstAsync<{ type: TransactionType }>(
    'SELECT type FROM categories WHERE id = ?',
    input.category_id
  );
  if (!category) {
    throw new Error('Selected category does not exist.');
  }
  if (category.type !== input.type) {
    throw new Error('Selected category does not match the transaction type.');
  }

  const result = await db.runAsync(
    `INSERT INTO transactions (type, amount, category_id, description, transaction_date)
     VALUES ($type, $amount, $category_id, $description, $transaction_date)`,
    {
      $type: input.type,
      $amount: input.amount,
      $category_id: input.category_id,
      $description: input.description?.trim() || null,
      $transaction_date: input.transaction_date,
    }
  );

  return result.lastInsertRowId;
}

/**
 * Current balance = opening balance + all recorded income - all recorded expenses.
 * MVP opening balance defaults to zero unless explicitly provided.
 */
export async function getBalanceSummary(
  db: SQLiteDatabase,
  openingBalance = 0
): Promise<BalanceSummary> {
  if (!Number.isFinite(openingBalance)) {
    throw new Error('Opening balance must be a valid number.');
  }

  const row = await db.getFirstAsync<{
    total_income: number;
    total_expenses: number;
  }>(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expenses
     FROM transactions`
  );

  const totalIncome = row?.total_income ?? 0;
  const totalExpenses = row?.total_expenses ?? 0;

  return {
    openingBalance,
    totalIncome,
    totalExpenses,
    currentBalance: openingBalance + totalIncome - totalExpenses,
  };
}

export async function getTransactionTotals(
  db: SQLiteDatabase,
  startDate: string,
  endDate: string
): Promise<TransactionTotals> {
  assertDateRange(startDate, endDate);

  const row = await db.getFirstAsync<{ income: number; expenses: number }>(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expenses
     FROM transactions
     WHERE transaction_date >= ? AND transaction_date < ?`,
    startDate,
    endDate
  );

  const income = row?.income ?? 0;
  const expenses = row?.expenses ?? 0;

  return {
    income,
    expenses,
    netCashFlow: income - expenses,
  };
}

export interface TransactionRangeOptions {
  limit?: number;
  type?: TransactionType;
}

export interface MonthlyTotals {
  /** Calendar month key in YYYY-MM format. */
  month: string;
  income: number;
  expenses: number;
}

const TRANSACTION_SELECT = `SELECT
   t.id,
   t.type,
   t.amount,
   t.category_id,
   t.description,
   t.transaction_date,
   t.created_at,
   t.updated_at,
   c.name AS category_name
 FROM transactions t
 INNER JOIN categories c ON c.id = t.category_id`;

export async function getTransactionsInRange(
  db: SQLiteDatabase,
  startDate: string,
  endDate: string,
  options: TransactionRangeOptions = {}
): Promise<TransactionWithCategory[]> {
  assertDateRange(startDate, endDate);
  const { limit, type } = options;

  if (limit !== undefined && (!Number.isInteger(limit) || limit <= 0)) {
    throw new Error('Limit must be a positive whole number.');
  }
  if (type !== undefined && type !== 'income' && type !== 'expense') {
    throw new Error('Invalid transaction type.');
  }

  let sql = `${TRANSACTION_SELECT}
     WHERE t.transaction_date >= ? AND t.transaction_date < ?`;

  const params: (string | number)[] = [startDate, endDate];
  if (type !== undefined) {
    sql += ' AND t.type = ?';
    params.push(type);
  }

  sql += ' ORDER BY t.transaction_date DESC, t.created_at DESC, t.id DESC';

  if (limit !== undefined) {
    sql += ' LIMIT ?';
    params.push(limit);
  }

  return db.getAllAsync<TransactionWithCategory>(sql, params);
}

export async function getAllTransactions(
  db: SQLiteDatabase
): Promise<TransactionWithCategory[]> {
  return db.getAllAsync<TransactionWithCategory>(
    `${TRANSACTION_SELECT}
     ORDER BY t.transaction_date ASC, t.id ASC`
  );
}

export async function getMonthlyTotals(
  db: SQLiteDatabase,
  startDate: string,
  endDate: string
): Promise<MonthlyTotals[]> {
  assertDateRange(startDate, endDate);

  return db.getAllAsync<MonthlyTotals>(
    `SELECT
       substr(transaction_date, 1, 7) AS month,
       COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expenses
     FROM transactions
     WHERE transaction_date >= ? AND transaction_date < ?
     GROUP BY substr(transaction_date, 1, 7)
     ORDER BY month ASC`,
    startDate,
    endDate
  );
}

export async function deleteTransaction(
  db: SQLiteDatabase,
  id: number
): Promise<boolean> {
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('Invalid transaction ID.');
  }

  const result = await db.runAsync('DELETE FROM transactions WHERE id = ?', id);
  return result.changes > 0;
}

export async function clearAllTransactions(
  db: SQLiteDatabase
): Promise<number> {
  const result = await db.runAsync('DELETE FROM transactions');
  return result.changes;
}
