/**
 * Chart data builders — pure derivations for the dashboard charts.
 */

import { allExpenseSummaries, monthKeyOf } from './finance-engine';
import { signedSavingCents, type MonthSummary, type Movement } from './types';

/** One month of the columns chart / monthly gallery. */
export interface MonthTotals {
  monthKey: string;
  incomeCents: number;
  expenseCents: number;
  savingsCents: number;
  /** Notion's "Dinero Restante": income − expense − savings. */
  remainingCents: number;
}

/**
 * Totals for the `count` calendar months ending at `endMonthKey` (inclusive),
 * oldest first. Months without movements appear with zeros so the time axis
 * has no gaps.
 */
export function monthlySeries(
  movements: readonly Movement[],
  endMonthKey: string,
  count: number,
): MonthTotals[] {
  const keys: string[] = [];
  let key = endMonthKey;
  for (let i = 0; i < count; i += 1) {
    keys.unshift(key);
    key = previousMonthKey(key);
  }

  const totals = new Map<string, { incomeCents: number; expenseCents: number; savingsCents: number }>(
    keys.map((monthKey) => [monthKey, { incomeCents: 0, expenseCents: 0, savingsCents: 0 }]),
  );
  for (const movement of movements) {
    const bucket = totals.get(monthKeyOf(movement.dateISO));
    if (bucket == null) {
      continue;
    }
    const amount = Math.max(0, movement.amountCents);
    if (movement.type === 'income') {
      bucket.incomeCents += amount;
    } else if (movement.type === 'expense') {
      bucket.expenseCents += amount;
    } else {
      bucket.savingsCents += signedSavingCents(movement);
    }
  }

  return keys.map((monthKey) => {
    const bucket = totals.get(monthKey)!;
    return {
      monthKey,
      ...bucket,
      remainingCents: bucket.incomeCents - bucket.expenseCents - bucket.savingsCents,
    };
  });
}

function previousMonthKey(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  const previousYear = month === 1 ? year - 1 : year;
  const previousMonth = month === 1 ? 12 : month - 1;
  return `${previousYear}-${String(previousMonth).padStart(2, '0')}`;
}

/** One floating bar of the waterfall. */
export interface WaterfallStep {
  /**
   * 'income' | 'others' | 'remaining' | a category id — the UI resolves the
   * display label from i18n.
   */
  id: string;
  kind: 'increase' | 'decrease' | 'saving' | 'total';
  /** Signed movement of this step (total carries the remaining money). */
  deltaCents: number;
  /** Running level BEFORE the step (0 for the total bar). */
  levelStartCents: number;
  /** Running level AFTER the step (the remaining itself for the total bar). */
  levelEndCents: number;
}

export interface Waterfall {
  steps: WaterfallStep[];
  /** Lowest running level reached (≤ 0). */
  minCents: number;
  /** Highest running level reached (≥ 0). */
  maxCents: number;
}

/**
 * Money evolution of the month: income up, expense categories down (largest
 * first, the tail grouped under 'others'), savings down as their own kind,
 * then "Dinero Restante" as the total bar.
 */
export function buildWaterfall(summary: MonthSummary, maxExpenseSteps = 5): Waterfall {
  const steps: WaterfallStep[] = [];
  let level = 0;

  if (summary.incomeCents > 0) {
    steps.push({
      id: 'income',
      kind: 'increase',
      deltaCents: summary.incomeCents,
      levelStartCents: level,
      levelEndCents: level + summary.incomeCents,
    });
    level += summary.incomeCents;
  }

  const activeExpenses = allExpenseSummaries(summary)
    .filter((expense) => expense.actualCents > 0)
    .sort((a, b) => b.actualCents - a.actualCents);
  const visible = activeExpenses.slice(0, maxExpenseSteps);
  const restCents = activeExpenses
    .slice(maxExpenseSteps)
    .reduce((sum, expense) => sum + expense.actualCents, 0);

  for (const expense of visible) {
    steps.push({
      id: expense.categoryId,
      kind: 'decrease',
      deltaCents: -expense.actualCents,
      levelStartCents: level,
      levelEndCents: level - expense.actualCents,
    });
    level -= expense.actualCents;
  }
  if (restCents > 0) {
    steps.push({
      id: 'others',
      kind: 'decrease',
      deltaCents: -restCents,
      levelStartCents: level,
      levelEndCents: level - restCents,
    });
    level -= restCents;
  }

  for (const saving of summary.savings) {
    if (saving.actualCents === 0) {
      continue;
    }
    // Withdrawals carry a negative actual, so their step rises: money
    // coming back from savings into the month's pool.
    steps.push({
      id: saving.categoryId,
      kind: 'saving',
      deltaCents: -saving.actualCents,
      levelStartCents: level,
      levelEndCents: level - saving.actualCents,
    });
    level -= saving.actualCents;
  }

  steps.push({
    id: 'remaining',
    kind: 'total',
    deltaCents: summary.remainingCents,
    levelStartCents: 0,
    levelEndCents: summary.remainingCents,
  });

  const levels = steps.flatMap((step) => [step.levelStartCents, step.levelEndCents]);
  return {
    steps,
    minCents: Math.min(0, ...levels),
    maxCents: Math.max(0, ...levels),
  };
}

/** One slice of the expense-share chart (the "donut", as a segmented bar). */
export interface ExpenseShare {
  /** Category id, or 'others' for the grouped tail. */
  id: string;
  amountCents: number;
  /** Rounded share of total expenses, 0–100. */
  percent: number;
}

/** Expense distribution of the month: top categories + grouped tail. */
export function expenseShares(summary: MonthSummary, maxSlices = 5): ExpenseShare[] {
  const active = allExpenseSummaries(summary)
    .filter((expense) => expense.actualCents > 0)
    .sort((a, b) => b.actualCents - a.actualCents);
  const totalCents = active.reduce((sum, expense) => sum + expense.actualCents, 0);
  if (totalCents <= 0) {
    return [];
  }

  const visible = active.slice(0, maxSlices);
  const restCents = active
    .slice(maxSlices)
    .reduce((sum, expense) => sum + expense.actualCents, 0);

  const slices: ExpenseShare[] = visible.map((expense) => ({
    id: expense.categoryId,
    amountCents: expense.actualCents,
    percent: Math.round((expense.actualCents / totalCents) * 100),
  }));
  if (restCents > 0) {
    slices.push({
      id: 'others',
      amountCents: restCents,
      percent: Math.round((restCents / totalCents) * 100),
    });
  }
  return slices;
}
