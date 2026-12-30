export interface MonthSelection {
  year: number;
  /** Calendar month from 1 to 12. */
  month: number;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function getCurrentMonth(now = new Date()): MonthSelection {
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

export function shiftMonth(selection: MonthSelection, delta: number): MonthSelection {
  const date = new Date(selection.year, selection.month - 1 + delta, 1);
  return { year: date.getFullYear(), month: date.getMonth() + 1 };
}

/**
 * Returns the half-open date range [startDate, endDate) for a calendar month,
 * matching the YYYY-MM-DD transaction_date format used by SQLite.
 */
export function getMonthRange(selection: MonthSelection): {
  startDate: string;
  endDate: string;
  date: Date;
} {
  const { year, month } = selection;
  const next = shiftMonth(selection, 1);

  return {
    startDate: `${year}-${pad(month)}-01`,
    endDate: `${next.year}-${pad(next.month)}-01`,
    date: new Date(year, month - 1, 1),
  };
}

export function getMonthKey(selection: MonthSelection): string {
  return `${selection.year}-${pad(selection.month)}`;
}

export function formatShortMonthYear(date: Date): string {
  return date.toLocaleDateString('id-ID', {
    month: 'short',
    year: 'numeric',
  });
}

export function formatTransactionDate(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  if (!year || !month || !day) return dateKey;

  return new Date(year, month - 1, day).toLocaleDateString('id-ID', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDayMonth(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  if (!year || !month || !day) return dateKey;

  return new Date(year, month - 1, day).toLocaleDateString('id-ID', {
    month: 'short',
    day: 'numeric',
  });
}
