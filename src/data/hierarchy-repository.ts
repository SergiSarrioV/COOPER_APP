/**
 * Persistence for the savings-hierarchy feature.
 *
 * Stores the single `FinancialSnapshot` as a JSON string in the on-device
 * key-value store (expo-sqlite/kv-store). Offline-first, no backend.
 *
 * Corruption policy: `loadFinancialSnapshot` never throws — anything missing,
 * unparseable, or shape-invalid yields `null` so the app falls back to the
 * onboarding/empty state instead of crashing.
 */

import Storage from 'expo-sqlite/kv-store';

import type { FinancialSnapshot } from '@/core/hierarchy';

const STORAGE_KEY = 'cooper.hierarchy.snapshot.v1';

/** Money fields must be integers (cents) and never negative. */
function isNonNegativeIntegerCents(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

/** Optional money fields: absent (pre-salary snapshots), null, or cents. */
function isOptionalCents(value: unknown): value is number | null | undefined {
  return value == null || isNonNegativeIntegerCents(value);
}

/** Strict structural validation of a decoded JSON value. */
function isFinancialSnapshot(
  value: unknown,
): value is FinancialSnapshot &
  Record<
    'monthlyExpensesCents' | 'monthlySalaryCents' | 'debtMonthlyPaymentCents',
    number | null | undefined
  > &
  Record<'investsMonthly', boolean | null | undefined> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    // Optional since the derived profile: null = "use the closes median".
    isOptionalCents(candidate.monthlyExpensesCents) &&
    isNonNegativeIntegerCents(candidate.savingsCents) &&
    isNonNegativeIntegerCents(candidate.expensiveDebtCents) &&
    isOptionalCents(candidate.monthlySalaryCents) &&
    isOptionalCents(candidate.debtMonthlyPaymentCents) &&
    // Tri-state since the derived profile: null = "measure it from closes".
    (candidate.investsMonthly == null || typeof candidate.investsMonthly === 'boolean') &&
    // A string that is not a parseable date would surface as "Invalid Date"
    // in the UI, so it is treated as corruption like everything else.
    typeof candidate.updatedAt === 'string' &&
    !Number.isNaN(Date.parse(candidate.updatedAt)) &&
    isOptionalTimestamp(candidate.savingsAnchorAt)
  );
}

/** Optional anchor: absent (pre-anchor snapshots), null, or a valid date. */
function isOptionalTimestamp(value: unknown): value is string | null | undefined {
  return value == null || (typeof value === 'string' && !Number.isNaN(Date.parse(value)));
}

/**
 * Loads the persisted snapshot.
 *
 * @returns The snapshot, or `null` when nothing is stored or the stored
 * value is corrupt (invalid JSON or wrong shape). Never throws.
 */
export async function loadFinancialSnapshot(): Promise<FinancialSnapshot | null> {
  try {
    const raw = await Storage.getItem(STORAGE_KEY);
    if (raw == null) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isFinancialSnapshot(parsed)) {
      return null;
    }
    // Rebuild explicitly so stray extra keys never leak into the app.
    return {
      monthlyExpensesCents: parsed.monthlyExpensesCents ?? null,
      savingsCents: parsed.savingsCents,
      expensiveDebtCents: parsed.expensiveDebtCents,
      monthlySalaryCents: parsed.monthlySalaryCents ?? null,
      debtMonthlyPaymentCents: parsed.debtMonthlyPaymentCents ?? null,
      investsMonthly: parsed.investsMonthly ?? null,
      updatedAt: parsed.updatedAt,
      savingsAnchorAt: (parsed as { savingsAnchorAt?: string | null }).savingsAnchorAt ?? null,
    };
  } catch {
    return null;
  }
}

/** Persists the snapshot, replacing any previous one. */
export async function saveFinancialSnapshot(
  snapshot: FinancialSnapshot,
): Promise<void> {
  await Storage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
}

/** Removes the stored snapshot (restoring a backup that predates the Escalera). */
export async function clearFinancialSnapshot(): Promise<void> {
  await Storage.removeItem(STORAGE_KEY);
}
