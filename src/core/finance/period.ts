/**
 * Period drill-down — day/week/month totals for the dashboard selector.
 * Pure and deterministic; the anchor date is always a parameter.
 *
 * Budgets are monthly by definition, so a `PeriodSummary` never carries
 * budget data: below month granularity the dashboard shows what was spent,
 * not budget-vs-real.
 */

import { categoriesOfType, signedSavingCents, type CategorySummary, type Movement } from './types';

export type Granularity = 'day' | 'week' | 'month';

/** Inclusive ISO `YYYY-MM-DD` range. */
export interface PeriodRange {
  startISO: string;
  endISO: string;
}

/** Totals of one day/week/month, plus its expense breakdown. */
export interface PeriodSummary {
  startISO: string;
  endISO: string;
  incomeCents: number;
  expenseCents: number;
  savingsCents: number;
  /** income − expense − savings, same definition as the monthly one. */
  remainingCents: number;
  /** Expense categories with activity in the range, sorted by spend desc. */
  expenses: CategorySummary[];
  movementCount: number;
}

/**
 * The day/week/month containing `dateISO`. Weeks run Monday–Sunday (the
 * convention of the app's Spanish source locale), also across month and
 * year boundaries.
 */
export function periodRange(dateISO: string, granularity: Granularity): PeriodRange {
  const [year, month, day] = dateISO.split('-').map(Number);

  if (granularity === 'day') {
    return { startISO: dateISO, endISO: dateISO };
  }

  if (granularity === 'week') {
    const weekday = new Date(year, month - 1, day).getDay();
    const mondayOffset = (weekday + 6) % 7; // getDay: Sun=0 → Mon-based 0–6.
    return {
      startISO: shiftDay(year, month, day, -mondayOffset),
      endISO: shiftDay(year, month, day, 6 - mondayOffset),
    };
  }

  const lastDay = new Date(year, month, 0).getDate();
  return { startISO: toISO(year, month, 1), endISO: toISO(year, month, lastDay) };
}

/**
 * Totals of an inclusive date range. Like `summarizeMonth`, pending
 * movements count (they are committed money); the monthly check is where
 * they get reviewed.
 */
export function summarizeRange(movements: readonly Movement[], range: PeriodRange): PeriodSummary {
  // ISO dates compare correctly as strings.
  const inRange = movements.filter(
    (movement) => movement.dateISO >= range.startISO && movement.dateISO <= range.endISO,
  );

  const expenseByCategory = new Map<string, number>();
  let incomeCents = 0;
  let expenseCents = 0;
  let savingsCents = 0;
  for (const movement of inRange) {
    const amount = Math.max(0, movement.amountCents);
    if (movement.type === 'income') {
      incomeCents += amount;
    } else if (movement.type === 'expense') {
      expenseCents += amount;
      expenseByCategory.set(
        movement.categoryId,
        (expenseByCategory.get(movement.categoryId) ?? 0) + amount,
      );
    } else {
      savingsCents += signedSavingCents(movement);
    }
  }

  const expenses: CategorySummary[] = categoriesOfType('expense')
    .map((category) => ({
      categoryId: category.id,
      actualCents: expenseByCategory.get(category.id) ?? 0,
      budgetCents: null,
      deviationCents: null,
    }))
    .filter((summary) => summary.actualCents > 0)
    .sort((a, b) => b.actualCents - a.actualCents);

  return {
    startISO: range.startISO,
    endISO: range.endISO,
    incomeCents,
    expenseCents,
    savingsCents,
    remainingCents: incomeCents - expenseCents - savingsCents,
    expenses,
    movementCount: inRange.length,
  };
}

function shiftDay(year: number, month: number, day: number, offset: number): string {
  const shifted = new Date(year, month - 1, day + offset);
  return toISO(shifted.getFullYear(), shifted.getMonth() + 1, shifted.getDate());
}

function toISO(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
