/**
 * Derived savings — the bridge between the Registro and the ladder.
 *
 * The snapshot's `savingsCents` is a manually entered baseline, anchored at
 * the day that FIELD was last edited (`savingsAnchorAt`; older snapshots
 * fall back to `updatedAt`). Everything the user logs as liquid saving
 * AFTER that day moves the ladder automatically; re-typing the balance
 * resets the anchor, because the new figure already includes what
 * accumulated — but editing any other form field must not.
 *
 * Pure and deterministic. No side effects, no framework imports.
 */

import { LIQUID_SAVING_CATEGORY_IDS, signedSavingCents, type Movement } from '../finance';
import type { FinancialSnapshot } from './types';

const LIQUID_IDS = new Set(LIQUID_SAVING_CATEGORY_IDS);

/**
 * Net liquid savings logged strictly after `anchorDayISO` (`YYYY-MM-DD`).
 *
 * Only liquid saving categories count — investment is level 4 of the
 * methodology and never feeds the cushion or the emergency fund. Same-day
 * movements are excluded on purpose: they are assumed to be part of the
 * balance the user typed that day.
 */
export function ledgerSavingsCents(
  movements: readonly Movement[],
  anchorDayISO: string,
): number {
  let total = 0;
  for (const movement of movements) {
    if (
      movement.type === 'saving' &&
      LIQUID_IDS.has(movement.categoryId) &&
      movement.dateISO > anchorDayISO
    ) {
      total += signedSavingCents(movement);
    }
  }
  return total;
}

/**
 * The savings the ladder should evaluate: the snapshot baseline plus the
 * net liquid savings logged after its anchor day. Withdrawals can push the
 * sum below the baseline, but never below zero.
 */
export function effectiveSavingsCents(
  snapshot: FinancialSnapshot,
  movements: readonly Movement[],
): number {
  return Math.max(0, snapshot.savingsCents + ledgerSavingsCents(movements, savingsAnchorDayISO(snapshot)));
}

/** The anchor day (`YYYY-MM-DD`) the ledger delta counts from. */
export function savingsAnchorDayISO(snapshot: FinancialSnapshot): string {
  return (snapshot.savingsAnchorAt ?? snapshot.updatedAt).slice(0, 10);
}
