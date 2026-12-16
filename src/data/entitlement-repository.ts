/**
 * Local cache of the COOPER Pro entitlement.
 *
 * StoreKit is the source of truth for whether the user owns Pro; this store is
 * only a fast-path cache so the app boots into the right state INSTANTLY and
 * keeps working OFFLINE (StoreKit is reconciled asynchronously by
 * `use-entitlement`). Same corruption policy as settings/goals: a read never
 * throws and degrades to `false` (locked) — the safe default, since the real
 * entitlement is re-derived from StoreKit on every launch and a false negative
 * self-heals the moment the device is online.
 *
 * Deliberately NOT part of backup export/restore and NOT wiped by
 * `wipeAllData()`: a purchase is not user data. A backup must never grant Pro
 * and "empezar de cero" must never revoke it — recovery is StoreKit's
 * "Restore Purchases", not our backup.
 */

import Storage from 'expo-sqlite/kv-store';

const ENTITLEMENT_KEY = 'cooper.entitlement.v1';

/** Reads the cached Pro flag. NEVER throws: absent key, unreadable store,
 * corrupt JSON and a wrong shape all degrade to `false` (locked). */
export async function loadProEntitlement(): Promise<boolean> {
  let raw: string | null;
  try {
    raw = await Storage.getItem(ENTITLEMENT_KEY);
  } catch {
    return false;
  }
  if (raw == null) {
    return false;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return false;
    }
    const candidate = parsed as Record<string, unknown>;
    return candidate.pro === true;
  } catch {
    return false;
  }
}

/** Persists the last-known Pro flag from StoreKit. */
export async function saveProEntitlement(pro: boolean): Promise<void> {
  await Storage.setItem(ENTITLEMENT_KEY, JSON.stringify({ pro }));
}
