/**
 * Recurring ("fijo") movements — monthly income/expense/saving templates.
 *
 * A template describes a movement that repeats every month, either for life
 * (`endMonthKey: null`) or until a given month. Instances are materialized
 * into the Registro log as REAL movements (the log stays the single source
 * of truth; the dashboard needs no special handling), one per month, when
 * the month arrives. `materializedThrough` tracks how far that has gone so
 * already-deleted or edited instances are never recreated.
 *
 * Pure TypeScript: no react, react-native, or expo imports. Money is integer cents.
 */

import type { Movement, MovementType } from './types';

export interface RecurringMovement {
  id: string;
  type: MovementType;
  categoryId: string;
  concept: string;
  /** Always positive; the sign is implied by `type`. */
  amountCents: number;
  /** First occurrence; its day repeats monthly (clamped to shorter months). */
  startISO: string;
  /** Last month (`YYYY-MM`) it applies to, or null = for life. */
  endMonthKey: string | null;
  /** Last month (`YYYY-MM`) whose instance was written to the log. */
  materializedThrough: string;
  /** Escalera debt this template pays monthly; instances inherit the link. */
  debtId?: string;
}

/** The month after a `YYYY-MM` key. */
export function nextMonthKey(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  const next = month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, '0')}`;
  return next;
}

/** The month before a `YYYY-MM` key. */
export function previousMonthKey(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  return month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, '0')}`;
}

/** Instance date for a month: the start day, clamped to the month's length. */
export function instanceDateISO(recurring: RecurringMovement, monthKey: string): string {
  const day = Number(recurring.startISO.slice(8, 10));
  const [year, month] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  return `${monthKey}-${String(Math.min(day, daysInMonth)).padStart(2, '0')}`;
}

/** Deterministic instance id — makes materialization idempotent by design. */
export function recurringInstanceId(recurringId: string, monthKey: string): string {
  return `rec-${recurringId}-${monthKey}`;
}

/**
 * The movements this template still has to materialize as of `todayMonthKey`
 * (months after `materializedThrough`, up to today and `endMonthKey`, both
 * inclusive). The current month's instance arrives as 'pending': committed,
 * surfaced by the monthly check until the user marks it paid. Instances for
 * months already past (a backdated template, or months the app wasn't
 * opened) arrive as 'paid' — a fixed movement already happened by then, and
 * flooding the check with settled months would drown the real pending ones.
 */
export function pendingInstances(
  recurring: RecurringMovement,
  todayMonthKey: string,
): Movement[] {
  const lastMonthKey =
    recurring.endMonthKey != null && recurring.endMonthKey < todayMonthKey
      ? recurring.endMonthKey
      : todayMonthKey;

  const instances: Movement[] = [];
  let monthKey = nextMonthKey(recurring.materializedThrough);
  while (monthKey <= lastMonthKey) {
    instances.push({
      id: recurringInstanceId(recurring.id, monthKey),
      dateISO: instanceDateISO(recurring, monthKey),
      type: recurring.type,
      categoryId: recurring.categoryId,
      concept: recurring.concept,
      amountCents: recurring.amountCents,
      status: monthKey < todayMonthKey ? 'paid' : 'pending',
      recurringId: recurring.id,
      // Conditional so an unlinked template keeps producing key-less
      // instances (absence round-trips through storage and backups).
      ...(recurring.debtId != null ? { debtId: recurring.debtId } : {}),
    });
    monthKey = nextMonthKey(monthKey);
  }
  return instances;
}
