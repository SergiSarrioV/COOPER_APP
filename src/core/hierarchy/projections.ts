/**
 * Savings-hierarchy methodology — projections.
 *
 * Pure and deterministic helpers derived from the FinancialSnapshot: the
 * salary-based savings goal and the expensive-debt payoff horizon. No side
 * effects, no framework imports; callers pass "today" in as a month key.
 */

/** Share of the net salary to save each month (the 50/30/20 rule). */
export const SAVINGS_GOAL_RATE = 0.2;

/** Salary-based savings targets per period, in cents. */
export interface SavingsGoal {
  monthlyCents: number;
  quarterlyCents: number;
  halfYearlyCents: number;
  yearlyCents: number;
}

/**
 * Savings targets for a net monthly salary: SAVINGS_GOAL_RATE of the salary
 * per month, and exact multiples of that monthly goal for the longer periods
 * (so the yearly goal is always 12× the monthly one, with no rounding drift).
 *
 * @returns null when the salary is unknown or not positive.
 */
export function savingsGoalForSalary(monthlySalaryCents: number | null): SavingsGoal | null {
  if (monthlySalaryCents == null || monthlySalaryCents <= 0) {
    return null;
  }
  const monthlyCents = Math.round(monthlySalaryCents * SAVINGS_GOAL_RATE);
  return {
    monthlyCents,
    quarterlyCents: monthlyCents * 3,
    halfYearlyCents: monthlyCents * 6,
    yearlyCents: monthlyCents * 12,
  };
}

/** How far a month has come toward the monthly savings goal. */
export interface SavingsGoalProgress {
  /** Whole percent of the goal covered so far; may exceed 100. */
  percent: number;
  /** Net savings the month has logged so far, in cents (never negative). */
  achievedCents: number;
}

/**
 * Progress toward the monthly savings goal, measured with the savings the
 * user actually logged that month (net of withdrawals) — not with leftover
 * money, which is not set aside until the monthly close converts it.
 *
 * @returns null when the goal is unknown or not positive.
 */
export function savingsGoalProgress(
  goalMonthlyCents: number | null,
  savedCents: number,
): SavingsGoalProgress | null {
  if (goalMonthlyCents == null || goalMonthlyCents <= 0) {
    return null;
  }
  const achievedCents = Math.max(0, savedCents);
  return {
    percent: Math.round((achievedCents / goalMonthlyCents) * 100),
    achievedCents,
  };
}

/** When the expensive debt will be gone, paying a fixed amount every month. */
export interface DebtPayoffProjection {
  /** Number of monthly payments still needed (the last one may be partial). */
  paymentsCount: number;
  /** `YYYY-MM` of the month the debt reaches zero. */
  payoffMonthKey: string;
}

/**
 * Projects the payoff of the expensive debt assuming the first payment
 * happens in `fromMonthKey` (so a debt cleared in one payment ends that same
 * month).
 *
 * @returns null when there is no debt, no positive monthly payment, or the
 * month key is malformed.
 */
export function projectDebtPayoff(
  debtCents: number,
  monthlyPaymentCents: number | null,
  fromMonthKey: string,
): DebtPayoffProjection | null {
  if (debtCents <= 0 || monthlyPaymentCents == null || monthlyPaymentCents <= 0) {
    return null;
  }
  const match = fromMonthKey.match(/^(\d{4})-(\d{2})$/);
  if (match == null) {
    return null;
  }
  const paymentsCount = Math.ceil(debtCents / monthlyPaymentCents);

  // Month arithmetic on the key itself; no Date, so no timezone surprises.
  const monthIndex = Number(match[1]) * 12 + (Number(match[2]) - 1) + (paymentsCount - 1);
  const year = Math.floor(monthIndex / 12);
  const month = (monthIndex % 12) + 1;
  return {
    paymentsCount,
    payoffMonthKey: `${year}-${String(month).padStart(2, '0')}`,
  };
}
