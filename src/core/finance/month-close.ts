/**
 * Month close — the closing ritual of the Check Mensual.
 *
 * A close is a per-month record of the user's closing decision: when it
 * happened and how much of the leftover was set aside as savings. The
 * movements log stays the single source of truth — the close never creates
 * money outside a movement, and `savedCents` is a historical note (editing
 * the created movement afterwards wins).
 *
 * Pure and deterministic; the current month, when relevant, is a parameter.
 */

import { monthKeyOf } from './finance-engine';
import { previousMonthKey } from './recurring';
import type { Movement } from './types';

/** The record of one closed month. */
export interface MonthClose {
  /** `YYYY-MM` of the closed month. */
  monthKey: string;
  /** ISO 8601 timestamp of when the user closed it. */
  closedAt: string;
  /** Cents set aside from the leftover at close time (0 = closed without saving). */
  savedCents: number;
  /** Id of the saving movement the close created, or null when none was. */
  movementId: string | null;
}

/** A month can be closed once it is over: strictly before the current one. */
export function isMonthClosable(monthKey: string, todayMonthKey: string): boolean {
  return /^\d{4}-\d{2}$/.test(monthKey) && monthKey < todayMonthKey;
}

/** The close record of a month, or null while it is still open. */
export function closeOf(closes: readonly MonthClose[], monthKey: string): MonthClose | null {
  return closes.find((close) => close.monthKey === monthKey) ?? null;
}

/**
 * The month the dashboard should call out: the previous month, only while it
 * has movements and no close yet. Older unclosed months stay closable via
 * the month selector but never nag, and an empty month has nothing to close.
 */
export function pendingCloseMonthKey(
  closes: readonly MonthClose[],
  movements: readonly Movement[],
  todayMonthKey: string,
): string | null {
  const previous = previousMonthKey(todayMonthKey);
  if (closeOf(closes, previous) != null) {
    return null;
  }
  const hasMovements = movements.some((movement) => monthKeyOf(movement.dateISO) === previous);
  return hasMovements ? previous : null;
}

/**
 * Last day of a month, as ISO `YYYY-MM-DD`. The saving movement a close
 * creates is dated here — not on the day the button is pressed — so the
 * money lands in the month it belongs to and that month's remaining money
 * goes to zero.
 */
export function lastDayOfMonthISO(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  return `${monthKey}-${String(lastDay).padStart(2, '0')}`;
}
