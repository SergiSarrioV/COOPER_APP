/**
 * Persistence for the personal savings goals.
 *
 * Stores the `Goal[]` list as a JSON string in the on-device key-value store
 * (expo-sqlite/kv-store). Offline-first, no backend.
 *
 * Unlike the debts registry there is NO legacy scalar to migrate from, so
 * key presence carries no meaning: an absent key IS the empty registry. The
 * corruption policy therefore differs from debts-repository on purpose — a
 * corrupt store (bad JSON or wrong shape) yields `[]`, never `null`, because
 * there is no seeding to re-run and `null` would invent a distinction no
 * caller could act on. Individually invalid entries are dropped, like the
 * finance repository does, to keep the app booting.
 */

import Storage from 'expo-sqlite/kv-store';

import type { Goal } from '@/core/goals';

const STORAGE_KEY = 'cooper.goals.v1';
const MONTH_KEY_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

let idCounter = 0;

/** Collision-safe enough for a single-device list (same scheme as debts). */
export function newGoalId(): string {
  idCounter += 1;
  return `gl-${Date.now().toString(36)}-${idCounter.toString(36)}`;
}

function isNonNegativeIntegerCents(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

/** Strict structural validation of a decoded JSON entry. */
function isGoal(value: unknown): value is Goal {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.name === 'string' &&
    isNonNegativeIntegerCents(candidate.targetCents) &&
    isNonNegativeIntegerCents(candidate.assignedCents) &&
    (candidate.dueMonthKey == null ||
      (typeof candidate.dueMonthKey === 'string' && MONTH_KEY_RE.test(candidate.dueMonthKey))) &&
    typeof candidate.achieved === 'boolean' &&
    typeof candidate.updatedAt === 'string' &&
    !Number.isNaN(Date.parse(candidate.updatedAt))
  );
}

/** Rebuild explicitly so stray extra keys never leak into the app. */
function rebuildGoal(goal: Goal): Goal {
  return {
    id: goal.id,
    name: goal.name,
    targetCents: goal.targetCents,
    assignedCents: goal.assignedCents,
    dueMonthKey: goal.dueMonthKey ?? null,
    achieved: goal.achieved,
    updatedAt: goal.updatedAt,
  };
}

/**
 * Loads the goals. NEVER throws: an absent key, an unreadable store,
 * corrupt JSON and a wrong shape all degrade to the empty list, and
 * individually invalid entries are dropped (see the header for why `[]`
 * instead of `null`).
 */
export async function loadGoals(): Promise<Goal[]> {
  let raw: string | null;
  try {
    raw = await Storage.getItem(STORAGE_KEY);
  } catch {
    return [];
  }
  if (raw == null) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isGoal).map(rebuildGoal);
  } catch {
    return [];
  }
}

/** Persists the whole list, replacing any previous one. */
export async function saveGoals(goals: readonly Goal[]): Promise<void> {
  await Storage.setItem(STORAGE_KEY, JSON.stringify(goals));
}

/** Removes the store (restoring a backup that predates personal goals). */
export async function clearGoalsStore(): Promise<void> {
  await Storage.removeItem(STORAGE_KEY);
}
