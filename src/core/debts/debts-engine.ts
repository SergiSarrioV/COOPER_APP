/**
 * Debts registry — aggregation engine for the ladder and the Escalera UI.
 *
 * Pure and deterministic. Honesty rules (app-wide "no invented numbers"):
 * - Level-2 progress exists only when EVERY expensive debt has a known
 *   original total; with partial data the aggregate is null (the ring keeps
 *   its indeterminate pin) even though each debt with an original may show
 *   its own ratio.
 * - The aggregate debt-free horizon is the LATEST individual payoff — never
 *   ceil(Σdebt/Σpayment), which lies whenever debt/payment ratios differ —
 *   and only exists when every active expensive debt has a payment.
 * - Settled debts count as fully paid in the ratio and never in the sums.
 */

import type { Movement } from '../finance';
import { projectDebtPayoff } from '../hierarchy';
import type { Debt } from './types';

function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/** Debts still being paid, in registry order. */
export function activeDebts(debts: readonly Debt[]): Debt[] {
  return debts.filter((debt) => !debt.settled);
}

/** What the ladder's level 2 evaluates: Σ outstanding of active expensive debts. */
export function expensiveOutstandingCents(debts: readonly Debt[]): number {
  let total = 0;
  for (const debt of debts) {
    if (!debt.settled && debt.expensive) {
      total += Math.max(0, debt.outstandingCents);
    }
  }
  return total;
}

/**
 * One debt's paid ratio in [0, 1]: settled counts as done; without an
 * original total there is no honest ratio (null). Interest can push
 * outstanding above the original — the ratio clamps at 0 instead of going
 * negative.
 */
export function debtProgress(debt: Debt): number | null {
  if (debt.settled) {
    return 1;
  }
  if (debt.originalCents == null || debt.originalCents <= 0) {
    return null;
  }
  return clamp01((debt.originalCents - debt.outstandingCents) / debt.originalCents);
}

/**
 * Aggregate level-2 ratio: Σ paid / Σ original over the expensive debts
 * (settled counted as fully paid). Null when there are none or when any
 * ACTIVE one lacks an original total — a partial ratio would be an
 * invented number on the ring. Settled debts without an original are
 * skipped instead: they never had a ratio in life, so excluding them is a
 * conservative lower bound, not an invention — and the debt seeded by the
 * scalar→list migration (original unknown) must not freeze the aggregate
 * forever once it is paid off and settled.
 */
export function expensiveDebtProgress(debts: readonly Debt[]): number | null {
  let paid = 0;
  let original = 0;
  let any = false;
  for (const debt of debts) {
    if (!debt.expensive) {
      continue;
    }
    if (debt.settled && (debt.originalCents == null || debt.originalCents <= 0)) {
      continue;
    }
    any = true;
    if (debt.originalCents == null || debt.originalCents <= 0) {
      return null;
    }
    original += debt.originalCents;
    paid += debt.settled
      ? debt.originalCents
      : Math.min(debt.originalCents, Math.max(0, debt.originalCents - debt.outstandingCents));
  }
  if (!any || original <= 0) {
    return null;
  }
  return clamp01(paid / original);
}

/**
 * The month (`YYYY-MM`) the user becomes free of expensive debt, keeping
 * current payments: the latest individual payoff. Null when there is no
 * active expensive debt or when any of them has no known payment.
 */
export function expensiveDebtFreeMonthKey(
  debts: readonly Debt[],
  fromMonthKey: string,
): string | null {
  // All projections share fromMonthKey, so the latest payoff is simply the
  // one needing the most payments (string comparison of keys would break
  // past year 9999).
  let latest: { paymentsCount: number; payoffMonthKey: string } | null = null;
  for (const debt of debts) {
    if (debt.settled || !debt.expensive || debt.outstandingCents <= 0) {
      continue;
    }
    const projection = projectDebtPayoff(debt.outstandingCents, debt.monthlyPaymentCents, fromMonthKey);
    if (projection == null) {
      return null;
    }
    if (latest == null || projection.paymentsCount > latest.paymentsCount) {
      latest = projection;
    }
  }
  return latest?.payoffMonthKey ?? null;
}

/**
 * Whole calendar months between a debt's last edit and today — the
 * staleness signal ("updated 2 months ago"). Both arguments are ISO dates;
 * the caller supplies today (core stays clock-free).
 */
export function monthsSinceUpdate(debt: Debt, todayISO: string): number {
  const updated = debt.updatedAt.slice(0, 7);
  const today = todayISO.slice(0, 7);
  const [uy, um] = updated.split('-').map(Number);
  const [ty, tm] = today.split('-').map(Number);
  if (!Number.isFinite(uy) || !Number.isFinite(um) || !Number.isFinite(ty) || !Number.isFinite(tm)) {
    return 0;
  }
  return Math.max(0, ty * 12 + tm - (uy * 12 + um));
}

/** Registry order for the UI: active expensive, active cheap, settled last. */
export function sortDebts(debts: readonly Debt[]): Debt[] {
  const rank = (debt: Debt) => (debt.settled ? 2 : debt.expensive ? 0 : 1);
  return [...debts].sort((a, b) => rank(a) - rank(b));
}

/**
 * Payments logged against this debt SINCE its outstanding was last typed:
 * Σ of paid expense movements linked via `debtId` and dated strictly after
 * the update day. Informative only — the typed outstanding never changes on
 * its own; this tells the user how much they've paid when they update it.
 *
 * Strictly after (not on) the update day: a payment logged the same day the
 * outstanding was retyped is usually already reflected in it, and counting
 * it would nag right after an update. Pending movements stay out — the
 * label says PAID, and an unpaid quota hasn't reduced any debt yet.
 */
export function paidSinceUpdateCents(debt: Debt, movements: readonly Movement[]): number {
  const updatedDay = debt.updatedAt.slice(0, 10);
  let total = 0;
  for (const movement of movements) {
    if (
      movement.type === 'expense' &&
      movement.debtId === debt.id &&
      movement.status === 'paid' &&
      movement.dateISO > updatedDay
    ) {
      total += Math.max(0, movement.amountCents);
    }
  }
  return total;
}

/**
 * Legacy scalars mirrored into exported snapshots: apps that predate the
 * registry ignore the backup's `debts` key, so the snapshot they DO read
 * must still describe the expensive debt. The payment mirrors Σ only when
 * EVERY active expensive debt declares one — with partial data the old app
 * would project a payoff date the new engine refuses to show (same
 * all-or-null rule as expensiveDebtFreeMonthKey).
 */
export function legacyDebtScalars(debts: readonly Debt[]): {
  expensiveDebtCents: number;
  debtMonthlyPaymentCents: number | null;
} {
  let paymentCents = 0;
  let allHavePayment = true;
  let anyActive = false;
  for (const debt of debts) {
    if (debt.settled || !debt.expensive) {
      continue;
    }
    anyActive = true;
    if (debt.monthlyPaymentCents != null && debt.monthlyPaymentCents > 0) {
      paymentCents += debt.monthlyPaymentCents;
    } else {
      allHavePayment = false;
    }
  }
  return {
    expensiveDebtCents: expensiveOutstandingCents(debts),
    debtMonthlyPaymentCents: anyActive && allHavePayment ? paymentCents : null,
  };
}
