/**
 * Persistence for the debts registry.
 *
 * Stores the `Debt[]` list as a JSON string in the on-device key-value store
 * (expo-sqlite/kv-store). Offline-first, no backend.
 *
 * Key PRESENCE is meaningful: an absent key means the store was never
 * migrated, and `ensureDebtsStore` seeds it once from the snapshot's legacy
 * scalars (`expensiveDebtCents`/`debtMonthlyPaymentCents`, the pre-registry
 * model). From then on those scalars are never read again — the registry is
 * the source of truth for level 2.
 *
 * Corruption policy: a corrupt STORE (bad JSON, wrong shape, or every entry
 * invalid) yields `null` (unmigrated) so the seeding re-runs from the frozen
 * scalars — an empty list would silently mark level 2 as completed. SOME
 * invalid entries are dropped, like the finance repository does, to keep
 * the app booting. An I/O failure while READING is different: it yields an
 * empty session list instead of `null`, because letting the migration
 * re-seed over a store that merely failed to read once would destroy it.
 */

import Storage from 'expo-sqlite/kv-store';

import type { Debt } from '@/core/debts';
import type { FinancialSnapshot } from '@/core/hierarchy';

const STORAGE_KEY = 'cooper.debts.v1';
const MONTH_KEY_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

let idCounter = 0;

/** Collision-safe enough for a single-device list (same scheme as movements). */
export function newDebtId(): string {
  idCounter += 1;
  return `db-${Date.now().toString(36)}-${idCounter.toString(36)}`;
}

function isNonNegativeIntegerCents(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isOptionalCents(value: unknown): value is number | null | undefined {
  return value == null || isNonNegativeIntegerCents(value);
}

/** Strict structural validation of a decoded JSON entry. */
function isDebt(value: unknown): value is Debt {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.name === 'string' &&
    isNonNegativeIntegerCents(candidate.outstandingCents) &&
    isOptionalCents(candidate.originalCents) &&
    isOptionalCents(candidate.monthlyPaymentCents) &&
    (candidate.dueMonthKey == null ||
      (typeof candidate.dueMonthKey === 'string' && MONTH_KEY_RE.test(candidate.dueMonthKey))) &&
    typeof candidate.expensive === 'boolean' &&
    typeof candidate.settled === 'boolean' &&
    typeof candidate.updatedAt === 'string' &&
    !Number.isNaN(Date.parse(candidate.updatedAt))
  );
}

/** Rebuild explicitly so stray extra keys never leak into the app. */
function rebuildDebt(debt: Debt): Debt {
  return {
    id: debt.id,
    name: debt.name,
    outstandingCents: debt.outstandingCents,
    originalCents: debt.originalCents ?? null,
    monthlyPaymentCents: debt.monthlyPaymentCents ?? null,
    dueMonthKey: debt.dueMonthKey ?? null,
    expensive: debt.expensive,
    settled: debt.settled,
    updatedAt: debt.updatedAt,
  };
}

/**
 * Loads the registry.
 *
 * @returns The list (possibly empty), or `null` when the store was never
 * created — the caller must migrate via `ensureDebtsStore`. Never throws.
 */
export async function loadDebts(): Promise<Debt[] | null> {
  let raw: string | null;
  try {
    raw = await Storage.getItem(STORAGE_KEY);
  } catch {
    // Read I/O failure — NOT "unmigrated": returning null here would let
    // ensureDebtsStore re-seed and overwrite a store that exists.
    return [];
  }
  if (raw == null) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return null;
    }
    const rebuilt = parsed.filter(isDebt).map(rebuildDebt);
    // Entries existed but none survived validation: that is a corrupt
    // store, not a deliberately empty registry.
    if (parsed.length > 0 && rebuilt.length === 0) {
      return null;
    }
    return rebuilt;
  } catch {
    return null;
  }
}

/** Persists the whole registry, replacing any previous one. */
export async function saveDebts(debts: readonly Debt[]): Promise<void> {
  await Storage.setItem(STORAGE_KEY, JSON.stringify(debts));
}

/** Removes the store (restoring a backup that predates the registry). */
export async function clearDebtsStore(): Promise<void> {
  await Storage.removeItem(STORAGE_KEY);
}

/**
 * The registry, migrating on first use: a positive legacy scalar becomes one
 * expensive debt (unnamed — the UI shows a generic label; no original total,
 * so level 2 keeps its honest indeterminate pin until the user edits it).
 * `updatedAt` inherits the snapshot's, preserving the real staleness signal.
 */
export async function ensureDebtsStore(snapshot: FinancialSnapshot | null): Promise<Debt[]> {
  const stored = await loadDebts();
  if (stored != null) {
    return stored;
  }
  const seed: Debt[] =
    snapshot != null && snapshot.expensiveDebtCents > 0
      ? [
          {
            id: newDebtId(),
            name: '',
            outstandingCents: snapshot.expensiveDebtCents,
            originalCents: null,
            monthlyPaymentCents: snapshot.debtMonthlyPaymentCents,
            dueMonthKey: null,
            expensive: true,
            settled: false,
            updatedAt: snapshot.updatedAt,
          },
        ]
      : [];
  await saveDebts(seed);
  return seed;
}
