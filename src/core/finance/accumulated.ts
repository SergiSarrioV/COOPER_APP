/**
 * Accumulated balance — the running "how much money do I have" figure.
 *
 * Unlike the per-month Dinero Restante (income − expense − savings of ONE
 * month, never chained), this figure CHAINS across months: the leftover of
 * every past month flows into the next one, so it answers "how much money do
 * I have in total" instead of "what did this month leave over".
 *
 * Savings movements are deliberately EXCLUDED. Moving money into a savings
 * envelope does not change how much money you have, so the balance is a
 * patrimonio ("net worth from cash flow"), not the month's free cash — only
 * `income` adds and `expense` subtracts. It is the cash-flow counterpart to
 * the ladder's accumulated pot, which instead tracks money explicitly set
 * aside as `saving`. An optional `openingCents` seeds money that predates the
 * first logged movement.
 *
 * Pure and deterministic; the reference month is a parameter. Money is
 * integer cents.
 */

import { monthKeyOf } from './finance-engine';
import { previousMonthKey } from './recurring';
import type { Movement } from './types';

/**
 * Signed cash-flow delta of a movement for the accumulated balance: income
 * adds, expense subtracts, savings are internal transfers and count as zero.
 */
function cashFlowCents(movement: Movement): number {
  const amount = Math.max(0, movement.amountCents);
  if (movement.type === 'income') {
    return amount;
  }
  if (movement.type === 'expense') {
    return -amount;
  }
  return 0;
}

/**
 * Net cash accumulated up to and including `uptoMonthKey`:
 *   openingCents + Σ (income − expense) of every movement dated on or before
 *   the end of that month.
 */
export function accumulatedBalanceCents(
  movements: readonly Movement[],
  uptoMonthKey: string,
  openingCents = 0,
): number {
  let total = openingCents;
  for (const movement of movements) {
    // `YYYY-MM` keys sort lexicographically, so string ≤ is chronological.
    if (monthKeyOf(movement.dateISO) <= uptoMonthKey) {
      total += cashFlowCents(movement);
    }
  }
  return total;
}

/** One month of the accumulated series. */
export interface AccumulatedPoint {
  monthKey: string;
  /** This month's own cash flow (income − expense). */
  netCents: number;
  /** Running accumulated balance at the END of this month. */
  balanceCents: number;
}

/**
 * Accumulated balance at the close of each of the `count` months ending at
 * `endMonthKey` (inclusive), oldest first. Movements before the window seed
 * the opening running level, so the earliest card already reflects all prior
 * history — the series is a true running total, never a windowed sum.
 */
export function accumulatedSeries(
  movements: readonly Movement[],
  endMonthKey: string,
  count: number,
  openingCents = 0,
): AccumulatedPoint[] {
  const keys: string[] = [];
  let key = endMonthKey;
  for (let i = 0; i < count; i += 1) {
    keys.unshift(key);
    key = previousMonthKey(key);
  }
  const firstKey = keys[0];

  const netByMonth = new Map<string, number>(keys.map((monthKey) => [monthKey, 0]));
  let before = openingCents;
  for (const movement of movements) {
    const monthKey = monthKeyOf(movement.dateISO);
    if (monthKey > endMonthKey) {
      continue;
    }
    const delta = cashFlowCents(movement);
    if (monthKey < firstKey) {
      // Everything older than the window collapses into the opening level.
      before += delta;
    } else {
      netByMonth.set(monthKey, (netByMonth.get(monthKey) ?? 0) + delta);
    }
  }

  let running = before;
  return keys.map((monthKey) => {
    const netCents = netByMonth.get(monthKey) ?? 0;
    running += netCents;
    return { monthKey, netCents, balanceCents: running };
  });
}
