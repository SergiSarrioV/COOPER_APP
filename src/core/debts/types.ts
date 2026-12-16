/**
 * Debts registry — domain types.
 *
 * Pure TypeScript: no react, react-native, or expo imports (see
 * docs/ARCHITECTURE.md). All money amounts are integer cents.
 *
 * The registry replaces the snapshot's single `expensiveDebtCents` scalar:
 * the ladder's level 2 is derived from the sum of expensive outstanding
 * amounts, and its progress becomes measurable when every expensive debt
 * knows its original total (see debts-engine.ts for the honesty rules).
 */

export interface Debt {
  id: string;
  /** User-facing name. Empty for the debt seeded by the scalar→list
   * migration — the UI shows a generic label instead. */
  name: string;
  /** Amount still to pay, in cents. */
  outstandingCents: number;
  /** Original total when known, in cents; null → no measurable ratio for
   * this debt (interest may push outstanding above it — ratios clamp). */
  originalCents: number | null;
  /** Monthly payment devoted to this debt, in cents; null when unknown. */
  monthlyPaymentCents: number | null;
  /** Contractual deadline (`YYYY-MM`) when known. Informative only — the
   * payoff projection is always derived from outstanding/payment. */
  dueMonthKey: string | null;
  /** True for expensive debt (> 8% APR): the only kind that blocks level 2
   * of the methodology. Cheap structured loans stay visible but never gate
   * the ladder. */
  expensive: boolean;
  /** Settled debts stay archived instead of deleted: they keep counting
   * toward the level-2 paid/total ratio so progress never jumps backwards
   * when a debt is paid off. */
  settled: boolean;
  /** ISO 8601 timestamp of the last edit — the staleness signal (a typed
   * outstanding ages every month the user keeps paying outside the app). */
  updatedAt: string;
}
