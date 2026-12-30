/**
 * Duitku SQLite Database Types
 *
 * Defines the row-shapes and domain types used across the database
 * layer. Keep these free of UI concerns; repositories map DB rows →
 * application entities before passing them downstream.
 */

export type TransactionType = 'income' | 'expense'

export interface CategoryRow {
  id: number
  name: string
  type: TransactionType
  is_default: number
  created_at: string
}

export interface TransactionRow {
  id: number
  type: TransactionType
  amount: number
  category_id: number
  description: string | null
  transaction_date: string
  created_at: string
  updated_at: string
}

export interface InsertCategory {
  name: string
  type: TransactionType
  is_default?: boolean
}

export interface InsertTransaction {
  type: TransactionType
  amount: number
  category_id: number
  description?: string | null
  transaction_date: string
}

export interface UpdateTransaction {
  description?: string | null
  transaction_date: string
  updated_at: string
}