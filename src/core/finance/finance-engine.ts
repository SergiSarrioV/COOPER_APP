/**
 * Finance engine — derives monthly summaries from the movements log.
 * Pure and deterministic; the current date, when relevant, is a parameter.
 */

import {
  categoriesOfType,
  signedSavingCents,
  type Budget,
  type CategorySummary,
  type MonthSummary,
  type Movement,
} from './types';

/** `YYYY-MM` key of a movement date (`YYYY-MM-DD`). */
export function monthKeyOf(dateISO: string): string {
  return dateISO.slice(0, 7);
}

/**
 * Months available in the dashboard selector: every month with movements
 * plus the current one, sorted descending (most recent first) and capped at
 * `limit` — older months drop off and stay reachable only via the calendar.
 */
export function availableMonthKeys(
  movements: readonly Movement[],
  currentMonthKey: string,
  limit = 6,
): string[] {
  const keys = new Set<string>([currentMonthKey]);
  for (const movement of movements) {
    keys.add(monthKeyOf(movement.dateISO));
  }
  return [...keys].sort().reverse().slice(0, limit);
}

/** Derives the full dashboard summary for one month. */
export function summarizeMonth(
  movements: readonly Movement[],
  budgets: readonly Budget[],
  monthKey: string,
): MonthSummary {
  const monthMovements = movements.filter((movement) => monthKeyOf(movement.dateISO) === monthKey);
  const monthBudgets = budgets.filter((budget) => budget.monthKey === monthKey);

  const actualByCategory = new Map<string, number>();
  let incomeCents = 0;
  let expenseCents = 0;
  let savingsCents = 0;
  let pendingCount = 0;
  let pendingCents = 0;
  for (const movement of monthMovements) {
    const amount = Math.max(0, movement.amountCents);
    // Savings are net: withdrawals carry their sign into the category rows
    // and the month total, so saving 500 and taking 200 back reads as 300.
    const signed = movement.type === 'saving' ? signedSavingCents(movement) : amount;
    actualByCategory.set(
      movement.categoryId,
      (actualByCategory.get(movement.categoryId) ?? 0) + signed,
    );
    if (movement.type === 'income') {
      incomeCents += amount;
    } else if (movement.type === 'expense') {
      expenseCents += amount;
    } else {
      savingsCents += signed;
    }
    if (movement.status === 'pending') {
      pendingCount += 1;
      pendingCents += amount;
    }
  }

  const budgetByCategory = new Map<string, number>(
    monthBudgets.map((budget) => [budget.categoryId, Math.max(0, budget.amountCents)]),
  );

  // Expenses show the whole catalog (the budget-table look): a category
  // without movements still needs a row to set its budget on.
  const expenseCategories = categoriesOfType('expense');
  const allExpenses = expenseCategories.map((category) =>
    toSummary(category.id, actualByCategory, budgetByCategory),
  );
  const fixedIds = new Set(
    expenseCategories.filter((category) => category.group === 'fixed').map((c) => c.id),
  );
  const fixedExpenses = allExpenses.filter((s) => fixedIds.has(s.categoryId)).sort(byActualDesc);
  const variableExpenses = allExpenses
    .filter((s) => !fixedIds.has(s.categoryId))
    .sort(byActualDesc);

  const incomes = activeSummaries('income', actualByCategory, budgetByCategory);
  const savings = activeSummaries('saving', actualByCategory, budgetByCategory);

  let budgetedCents = 0;
  let spentCents = 0;
  for (const summary of allExpenses) {
    if (summary.budgetCents != null) {
      budgetedCents += summary.budgetCents;
      spentCents += summary.actualCents;
    }
  }

  return {
    monthKey,
    incomeCents,
    expenseCents,
    savingsCents,
    balanceCents: incomeCents - expenseCents,
    remainingCents: incomeCents - expenseCents - savingsCents,
    fixedExpenses,
    variableExpenses,
    incomes,
    savings,
    budgetUsage: {
      budgetedCents,
      spentCents,
      percent: budgetedCents > 0 ? Math.round((spentCents / budgetedCents) * 100) : null,
    },
    pending: { count: pendingCount, amountCents: pendingCents },
    overBudgetCategoryIds: allExpenses
      .filter((s) => s.deviationCents != null && s.deviationCents > 0)
      .map((s) => s.categoryId),
  };
}

/** All expense summaries of a month, catalog order (both groups). */
export function allExpenseSummaries(summary: MonthSummary): CategorySummary[] {
  return [...summary.fixedExpenses, ...summary.variableExpenses];
}

function activeSummaries(
  type: 'income' | 'saving',
  actualByCategory: ReadonlyMap<string, number>,
  budgetByCategory: ReadonlyMap<string, number>,
): CategorySummary[] {
  return categoriesOfType(type)
    .map((category) => toSummary(category.id, actualByCategory, budgetByCategory))
    // ≠ 0, not > 0: saving withdrawals carry a negative actual and must show.
    .filter((summary) => summary.actualCents !== 0 || summary.budgetCents != null)
    .sort(byActualDesc);
}

function toSummary(
  categoryId: string,
  actualByCategory: ReadonlyMap<string, number>,
  budgetByCategory: ReadonlyMap<string, number>,
): CategorySummary {
  const actualCents = actualByCategory.get(categoryId) ?? 0;
  const budgetCents = budgetByCategory.get(categoryId) ?? null;
  return {
    categoryId,
    actualCents,
    budgetCents,
    deviationCents: budgetCents == null ? null : actualCents - budgetCents,
  };
}

function byActualDesc(a: CategorySummary, b: CategorySummary): number {
  return b.actualCents - a.actualCents;
}
