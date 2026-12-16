/**
 * Derived profile — salary and essential expenses measured from real data.
 *
 * The "Tus datos" form used to demand two constants the user cannot really
 * know (a salary that varies, essential expenses that only exist once the
 * month happened). This engine derives both from the Registro instead:
 *
 * - Only CLOSED months feed the medians, so the figures move at the closing
 *   ritual — never mid-month while the log is still incomplete.
 * - Salary = median of the `salario` income logged per closed month; while
 *   no closed month carries one, the active recurring nómina template(s)
 *   are the cold-start signal.
 * - Essential expenses = median of the spend in ESSENTIAL_EXPENSE_CATEGORY_IDS
 *   per closed month. No template fallback: until a month closes with
 *   essential spend, only the user can say what living costs.
 * - A median needs signal: closed months where the metric is zero are
 *   skipped (an empty month is far more likely an unlogged one), and only
 *   the PROFILE_MEDIAN_WINDOW most recent qualifying months count, so an
 *   old salary never drags a raise down forever.
 * - Level 4 ("I contribute to my future") is measured too: the user invests
 *   monthly when every one of the INVESTS_WINDOW most recent closed months
 *   with any activity carries an Investment contribution. Null while no
 *   closed month has activity — a boolean here would be an invented answer.
 *
 * Pure and deterministic; "today", when relevant, is a parameter.
 */

import {
  ESSENTIAL_EXPENSE_CATEGORY_IDS,
  INVESTMENT_SAVING_CATEGORY_ID,
  monthKeyOf,
  type MonthClose,
  type Movement,
  type RecurringMovement,
} from '../finance';

/** Closed months feeding each median: the most recent ones with signal. */
export const PROFILE_MEDIAN_WINDOW = 6;

/**
 * Closed months (with activity) the invests-monthly check inspects. "Every
 * month" needs more than one data point, but demanding a long streak would
 * punish whoever just started contributing.
 */
export const INVESTS_WINDOW = 3;

/** Where a derived salary came from (the UI says so, honestly). */
export type SalarySource = 'closes' | 'recurring';

export interface DerivedProfile {
  /** Median monthly `salario` income, template sum, or null (manual only). */
  salaryCents: number | null;
  salarySource: SalarySource | null;
  /** Closed months feeding the salary median (0 when source is not closes). */
  salaryMonthCount: number;
  /** Median monthly essential spend, or null while no closed month has any. */
  essentialExpensesCents: number | null;
  /** Closed months feeding the essential-expenses median. */
  essentialMonthCount: number;
  /**
   * Measured level 4: true when every inspected month carries an Investment
   * contribution, false when any lacks one, null while there is no closed
   * month with activity to inspect.
   */
  investsMonthly: boolean | null;
  /** Closed months with activity the invests check inspected (0 when null). */
  investsMonthCount: number;
}

const ESSENTIAL_IDS = new Set(ESSENTIAL_EXPENSE_CATEGORY_IDS);

/** Derives the measured salary and essential expenses. See module doc. */
export function deriveProfile(
  closes: readonly MonthClose[],
  movements: readonly Movement[],
  recurring: readonly RecurringMovement[],
  todayMonthKey: string,
): DerivedProfile {
  const closedMonthKeys = new Set(closes.map((close) => close.monthKey));

  // One pass over the log: per-closed-month totals of each metric. Pending
  // movements count — committed money is spent money everywhere in the app.
  const salaryByMonth = new Map<string, number>();
  const essentialByMonth = new Map<string, number>();
  // Activity signal for the invests check: any movement marks the month as
  // inspectable (a closed month with nothing logged is skipped, like the
  // zero months of the medians), an Investment contribution flags it true.
  const investByActiveMonth = new Map<string, boolean>();
  for (const movement of movements) {
    const monthKey = monthKeyOf(movement.dateISO);
    if (!closedMonthKeys.has(monthKey)) {
      continue;
    }
    const amount = Math.max(0, movement.amountCents);
    if (movement.type === 'income' && movement.categoryId === 'salario') {
      salaryByMonth.set(monthKey, (salaryByMonth.get(monthKey) ?? 0) + amount);
    } else if (movement.type === 'expense' && ESSENTIAL_IDS.has(movement.categoryId)) {
      essentialByMonth.set(monthKey, (essentialByMonth.get(monthKey) ?? 0) + amount);
    }
    const invests =
      movement.type === 'saving' &&
      movement.categoryId === INVESTMENT_SAVING_CATEGORY_ID &&
      amount > 0;
    investByActiveMonth.set(monthKey, (investByActiveMonth.get(monthKey) ?? false) || invests);
  }

  const salarySamples = windowedSamples(salaryByMonth);
  const essentialSamples = windowedSamples(essentialByMonth);
  const investSamples = [...investByActiveMonth.entries()]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .slice(0, INVESTS_WINDOW);

  let salaryCents: number | null = null;
  let salarySource: SalarySource | null = null;
  if (salarySamples.length > 0) {
    salaryCents = median(salarySamples);
    salarySource = 'closes';
  } else {
    const templateCents = activeSalaryTemplateCents(recurring, todayMonthKey);
    if (templateCents > 0) {
      salaryCents = templateCents;
      salarySource = 'recurring';
    }
  }

  return {
    salaryCents,
    salarySource,
    salaryMonthCount: salarySamples.length,
    essentialExpensesCents: essentialSamples.length > 0 ? median(essentialSamples) : null,
    essentialMonthCount: essentialSamples.length,
    investsMonthly:
      investSamples.length === 0 ? null : investSamples.every(([, invests]) => invests),
    investsMonthCount: investSamples.length,
  };
}

/**
 * Monthly sum of the active recurring nómina templates — the cold-start
 * salary before any close carries one. Ended templates and jobs that have
 * not started yet are not income today, so they never count.
 */
function activeSalaryTemplateCents(
  recurring: readonly RecurringMovement[],
  todayMonthKey: string,
): number {
  let total = 0;
  for (const template of recurring) {
    if (
      template.type === 'income' &&
      template.categoryId === 'salario' &&
      monthKeyOf(template.startISO) <= todayMonthKey &&
      (template.endMonthKey == null || template.endMonthKey >= todayMonthKey)
    ) {
      total += Math.max(0, template.amountCents);
    }
  }
  return total;
}

/** Positive totals of the most recent window of months, by month key. */
function windowedSamples(totalsByMonth: ReadonlyMap<string, number>): number[] {
  return [...totalsByMonth.entries()]
    .filter(([, total]) => total > 0)
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .slice(0, PROFILE_MEDIAN_WINDOW)
    .map(([, total]) => total);
}

/** Median of integer cents; an even count averages the two middle values. */
function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}
