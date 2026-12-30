import type { SQLiteDatabase } from 'expo-sqlite';

import type { CategoryRow, TransactionType } from '@/core/database/types';

export async function getCategoriesByType(
  db: SQLiteDatabase,
  type: TransactionType
): Promise<CategoryRow[]> {
  return db.getAllAsync<CategoryRow>(
    `SELECT id, name, type, is_default, created_at
     FROM categories
     WHERE type = ?
     ORDER BY is_default DESC, name COLLATE NOCASE ASC`,
    type
  );
}

export async function getAllCategories(
  db: SQLiteDatabase
): Promise<CategoryRow[]> {
  return db.getAllAsync<CategoryRow>(
    `SELECT id, name, type, is_default, created_at
     FROM categories
     ORDER BY type DESC, is_default DESC, name COLLATE NOCASE ASC`
  );
}
