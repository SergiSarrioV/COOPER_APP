/**
 * Auto-budgets — the 50/30/20 rule turned into per-category expense budgets.
 *
 * The user picks which expense categories Cooper manages (the auto filter,
 * remembered per month); everything else stays manual. Each bucket — needs
 * 50 % (the essential catalog), wants 30 % (the rest) — takes its share of
 * the month's salary, subtracts the manual budgets already committed in that
 * bucket, and splits what remains among the auto categories weighted by
 * their spend over the three previous months (no history → equal share).
 *
 * Plans are derived at read time, never stored: a different salary next
 * month reshapes the budgets by construction. A stored budget row always
 * wins over the plan (*un valor elegido no cambia solo*), and a bucket
 * exhausted by manual rows is a soft warning, never a barrier. The
 * remaining 20 % is the savings goal the hierarchy already tracks
 * (SAVINGS_GOAL_RATE) — not this module's job.
 *
 * Pure TypeScript: no react, react-native, or expo imports. Money is integer cents.
 */

import { monthKeyOf } from './finance-engine';
import { previousMonthKey } from './recurring';
import {
  CATEGORIES,
  ESSENTIAL_EXPENSE_CATEGORY_IDS,
  SALARY_INCOME_CATEGORY_ID,
  type Budget,
  type Movement,
} from './types';

/** Share of the salary each bucket may plan. The missing 20 % is savings. */
export const NEEDS_RATE = 0.5;
export const WANTS_RATE = 0.3;

/** Months of spending history that weight the split inside a bucket. */
export const AUTO_BUDGET_HISTORY_MONTHS = 3;

/** 50/30/20 expense buckets: needs = the essential catalog, wants = the rest. */
export type BudgetBucket = 'needs' | 'wants';

/**
 * The auto filter as chosen in one month. A month without its own entry
 * inherits the latest earlier one (see `autoConfigFor`), so July can manage
 * different categories than June without rewriting June's plan. An empty
 * `categoryIds` is meaningful: it turns the automation off from that month.
 */
export interface AutoBudgetConfig {
  /** `YYYY-MM`. */
  monthKey: string;
  /** Expense category ids Cooper budgets automatically. */
  categoryIds: string[];
}

/** Where the salary feeding a plan came from. */
export type AutoSalaryOrigin = 'registered' | 'fallback';

/** What the auto engine derives for one month. */
export interface AutoBudgetPlan {
  monthKey: string;
  /**
   * Computed rows (all > 0) for the managed categories. Feed them together
   * with the stored rows to `summarizeMonth` via `mergeBudgets`.
   */
  budgets: Budget[];
  /** Filter ids actually managed this month — a stored (manual) row for the
   * month takes a category out of the plan until it is cleared. */
  managedCategoryIds: string[];
  /** Salary the plan used, or null when none is known (no rows then). */
  salaryCents: number | null;
  /** 'registered' = the month's own nómina; 'fallback' = the stable salary
   * (Escalera manual or derived median) until the nómina arrives. */
  salaryOrigin: AutoSalaryOrigin | null;
  /** Buckets with managed categories whose whole share is already committed
   * to manual budgets — surfaced as a soft warning, never a barrier. */
  exhaustedBuckets: BudgetBucket[];
}

export interface AutoBudgetInput {
  movements: readonly Movement[];
  /** Stored (manual) budgets, all months. */
  budgets: readonly Budget[];
  monthKey: string;
  /** The filter in force for the month (resolve it with `autoConfigFor`). */
  autoCategoryIds: readonly string[];
  /** Stable salary used until the month registers its own nómina. */
  fallbackSalaryCents: number | null;
}

/** Bucket of an expense category; null for non-expense (never budgetable). */
export function bucketOfCategory(categoryId: string): BudgetBucket | null {
  const category = CATEGORIES.find((entry) => entry.id === categoryId);
  if (category == null || category.type !== 'expense') {
    return null;
  }
  return ESSENTIAL_EXPENSE_CATEGORY_IDS.includes(categoryId) ? 'needs' : 'wants';
}

/**
 * The auto filter in force for a month: its own entry when it has one, else
 * the latest earlier one. Months before every entry have no filter (null) —
 * history from before the feature stays manual.
 */
export function autoConfigFor(
  configs: readonly AutoBudgetConfig[],
  monthKey: string,
): AutoBudgetConfig | null {
  let best: AutoBudgetConfig | null = null;
  for (const config of configs) {
    if (config.monthKey <= monthKey && (best == null || config.monthKey > best.monthKey)) {
      best = config;
    }
  }
  return best;
}

/** Nómina actually registered in the month (pending counts, like totals). */
export function registeredSalaryCents(
  movements: readonly Movement[],
  monthKey: string,
): number {
  let total = 0;
  for (const movement of movements) {
    if (
      movement.type === 'income' &&
      movement.categoryId === SALARY_INCOME_CATEGORY_ID &&
      monthKeyOf(movement.dateISO) === monthKey
    ) {
      total += Math.max(0, movement.amountCents);
    }
  }
  return total;
}

/** Derives the month's auto-budget plan. Pure and deterministic. */
export function autoBudgetPlan(input: AutoBudgetInput): AutoBudgetPlan {
  const { movements, budgets, monthKey, autoCategoryIds, fallbackSalaryCents } = input;

  const monthBudgets = budgets.filter((budget) => budget.monthKey === monthKey);
  const overridden = new Set(monthBudgets.map((budget) => budget.categoryId));
  // Only expense categories can be managed; unknown ids and duplicates drop.
  const managedCategoryIds = [...new Set(autoCategoryIds)].filter(
    (categoryId) => bucketOfCategory(categoryId) != null && !overridden.has(categoryId),
  );

  const registered = registeredSalaryCents(movements, monthKey);
  const fallback =
    fallbackSalaryCents != null && fallbackSalaryCents > 0 ? fallbackSalaryCents : null;
  const salaryCents = registered > 0 ? registered : fallback;
  const salaryOrigin: AutoSalaryOrigin | null =
    registered > 0 ? 'registered' : fallback != null ? 'fallback' : null;

  if (salaryCents == null || managedCategoryIds.length === 0) {
    return {
      monthKey,
      budgets: [],
      managedCategoryIds,
      salaryCents,
      salaryOrigin,
      exhaustedBuckets: [],
    };
  }

  const historySpentCents = spentByCategory(movements, historyWindow(monthKey));

  const planned: Budget[] = [];
  const exhaustedBuckets: BudgetBucket[] = [];
  for (const bucket of ['needs', 'wants'] as const) {
    const autos = managedCategoryIds
      .filter((categoryId) => bucketOfCategory(categoryId) === bucket)
      .map((categoryId) => ({
        categoryId,
        historyCents: historySpentCents.get(categoryId) ?? 0,
      }));
    if (autos.length === 0) {
      continue;
    }
    const bucketCents = Math.round(salaryCents * (bucket === 'needs' ? NEEDS_RATE : WANTS_RATE));
    // Manual rows of the SAME bucket commit part of its share first, so the
    // planned total of the bucket honors the rule for real.
    const manualCents = monthBudgets
      .filter((budget) => bucketOfCategory(budget.categoryId) === bucket)
      .reduce((total, budget) => total + Math.max(0, budget.amountCents), 0);
    const remainingCents = Math.max(0, bucketCents - manualCents);
    if (remainingCents === 0) {
      exhaustedBuckets.push(bucket);
      continue;
    }
    for (const [categoryId, amountCents] of allocateBucket(remainingCents, autos)) {
      if (amountCents > 0) {
        planned.push({ monthKey, categoryId, amountCents });
      }
    }
  }

  return {
    monthKey,
    budgets: planned,
    managedCategoryIds,
    salaryCents,
    salaryOrigin,
    exhaustedBuckets,
  };
}

/**
 * Stored rows plus the plan's — safe to feed straight into `summarizeMonth`.
 * The plan never covers a category that already has a stored row for its
 * month, so the merge cannot produce duplicates.
 */
export function mergeBudgets(stored: readonly Budget[], plan: AutoBudgetPlan): Budget[] {
  return [...stored, ...plan.budgets];
}

/** The N months before (never including) the plan's month. */
function historyWindow(monthKey: string): Set<string> {
  const keys = new Set<string>();
  let key = monthKey;
  for (let i = 0; i < AUTO_BUDGET_HISTORY_MONTHS; i += 1) {
    key = previousMonthKey(key);
    keys.add(key);
  }
  return keys;
}

/** Expense spend per category inside the window (pending counts, like totals). */
function spentByCategory(
  movements: readonly Movement[],
  window: ReadonlySet<string>,
): Map<string, number> {
  const spent = new Map<string, number>();
  for (const movement of movements) {
    if (movement.type === 'expense' && window.has(monthKeyOf(movement.dateISO))) {
      spent.set(
        movement.categoryId,
        (spent.get(movement.categoryId) ?? 0) + Math.max(0, movement.amountCents),
      );
    }
  }
  return spent;
}

/**
 * Splits a bucket's remaining cents among its auto categories: proportional
 * to history when every category has a signal, equal when none does. Mixed
 * case: no-history categories reserve the equal-split share (1/N) first —
 * zero history is no signal, not a zero budget — and the rest goes by weight.
 */
function allocateBucket(
  remainingCents: number,
  autos: readonly { categoryId: string; historyCents: number }[],
): Map<string, number> {
  const shares = new Map<string, number>();
  const withHistory = autos.filter((auto) => auto.historyCents > 0);

  if (withHistory.length === 0 || withHistory.length === autos.length) {
    const weights = autos.map((auto) => (withHistory.length === 0 ? 1 : auto.historyCents));
    const amounts = distributeCents(remainingCents, weights);
    autos.forEach((auto, index) => shares.set(auto.categoryId, amounts[index]));
    return shares;
  }

  const reserveEachCents = Math.floor(remainingCents / autos.length);
  let restCents = remainingCents;
  for (const auto of autos) {
    if (auto.historyCents === 0) {
      shares.set(auto.categoryId, reserveEachCents);
      restCents -= reserveEachCents;
    }
  }
  const amounts = distributeCents(
    restCents,
    withHistory.map((auto) => auto.historyCents),
  );
  withHistory.forEach((auto, index) => shares.set(auto.categoryId, amounts[index]));
  return shares;
}

/**
 * Largest-remainder split: integer cents that sum EXACTLY to `totalCents`,
 * proportional to `weights` (floors first, then one leftover cent at a time
 * to the largest fractional part; index order breaks ties, so it's stable).
 */
function distributeCents(totalCents: number, weights: readonly number[]): number[] {
  const weightSum = weights.reduce((total, weight) => total + weight, 0);
  if (totalCents <= 0 || weightSum <= 0) {
    return weights.map(() => 0);
  }
  const raw = weights.map((weight) => (totalCents * weight) / weightSum);
  const amounts = raw.map(Math.floor);
  let leftover = totalCents - amounts.reduce((total, amount) => total + amount, 0);
  const byFraction = raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (const { index } of byFraction) {
    if (leftover <= 0) {
      break;
    }
    amounts[index] += 1;
    leftover -= 1;
  }
  return amounts;
}
