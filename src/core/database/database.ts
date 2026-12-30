/**
 * Duitku SQLite Database Core
 *
 * Shared types, constants, and migration SQL for the app's local database.
 * The `initializeDatabase` function is the `onInit` callback for
 * `SQLiteProvider`.
 */

import type { SQLiteDatabase } from 'expo-sqlite'

export const DATABASE_NAME = 'duitku.db'

export type {
  TransactionRow,
  CategoryRow,
  InsertCategory,
  InsertTransaction,
  UpdateTransaction,
} from './types'

/**
 * Migration SQL strings keyed by version.
 * Apply inside a single transaction; `user_version` is bumped at the end.
 */
export const migrationSql = {
  1: `
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE categories (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT    NOT NULL,
      type        TEXT    NOT NULL CHECK (type IN ('income', 'expense')),
      is_default  INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
      created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
      UNIQUE (name COLLATE NOCASE, type),
      UNIQUE (id, type)
    );
    CREATE INDEX idx_categories_type ON categories(type);

    CREATE TABLE transactions (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      type              TEXT    NOT NULL CHECK (type IN ('income', 'expense')),
      amount            INTEGER NOT NULL CHECK (amount > 0),
      category_id       INTEGER NOT NULL,
      description       TEXT,
      transaction_date  TEXT    NOT NULL,
      created_at        TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at        TEXT    NOT NULL DEFAULT (datetime('now')),

      CONSTRAINT fk_transactions_category
        FOREIGN KEY (category_id, type)
        REFERENCES categories (id, type)
        ON DELETE RESTRICT
    );
    CREATE INDEX idx_transactions_date_desc ON transactions (transaction_date DESC);
    CREATE INDEX idx_transactions_type_date ON transactions (type, transaction_date DESC);
    CREATE INDEX idx_transactions_category_date ON transactions (category_id, transaction_date DESC);
  `,
  2: 'PRAGMA user_version = 2',
}

/**
 * Initialize the database: read user_version, run pending migrations,
 * and seed default categories atomically.
 *
 * Must be passed as `onInit` to `SQLiteProvider`. Returns void since
 * the schema version is persisted in the database header (`PRAGMA user_version`)
 * and can be queried later if needed.
 */
export async function initializeDatabase(
  db: SQLiteDatabase
): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')

  const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version')
  if (version === null) {
    throw new Error('Could not read the database schema version')
  }
  if (version.user_version > 1) {
    throw new Error(`Database schema is newer than this app supports (v${version.user_version})`)
  }

  await db.withTransactionAsync(async () => {
    if (version.user_version < 1) {
      await db.execAsync(migrationSql[1])

      // Seed default categories idempotently – UNIQUE (name, type) with
      // COLLATE NOCASE ensures duplicates are silently ignored.
      const defaultCategories = [
        { name: 'Food', type: 'expense' as const },
        { name: 'Transport', type: 'expense' as const },
        { name: 'Bills', type: 'expense' as const },
        { name: 'Shopping', type: 'expense' as const },
        { name: 'Entertainment', type: 'expense' as const },
        { name: 'Health', type: 'expense' as const },
        { name: 'Education', type: 'expense' as const },
        { name: 'Other', type: 'expense' as const },
        { name: 'Salary', type: 'income' as const },
        { name: 'Freelance', type: 'income' as const },
        { name: 'Business', type: 'income' as const },
        { name: 'Investment', type: 'income' as const },
        { name: 'Gift', type: 'income' as const },
        { name: 'Other', type: 'income' as const },
      ]

      for (const cat of defaultCategories) {
        await db.runAsync(
          `INSERT OR IGNORE INTO categories (name, type, is_default) VALUES ($name, $type, 1)`,
          { $name: cat.name, $type: cat.type }
        )
      }
    }

    if (version.user_version < 1) {
      await db.execAsync('PRAGMA user_version = 1')
    }
  })
}