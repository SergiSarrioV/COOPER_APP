/**
 * Personal savings goals — domain types.
 *
 * Pure TypeScript: no react, react-native, or expo imports (see
 * docs/ARCHITECTURE.md). All money amounts are integer cents.
 *
 * Goals are the ENVELOPE model over the single existing savings pot: each
 * goal earmarks a slice (`assignedCents`) of the liquid savings the ladder
 * already measures. Creating goals never moves money and never changes
 * levels 1–4 of the methodology — level 5 simply gains an honest aggregate
 * ratio (see goals-engine.ts).
 */

export interface Goal {
  id: string;
  /** User-facing name. The form requires it, so it is never empty in
   * practice — a goal without a name has nothing to save FOR. */
  name: string;
  /** Amount the user wants to reach, in cents. Chosen by the user and
   * therefore legitimate ("a chosen value never changes on its own"): the
   * app never recalculates or adjusts it. */
  targetCents: number;
  /** Slice of the liquid savings pot earmarked for this goal, in cents. A
   * VISUAL partition of money that already exists — never new money, never
   * subtracted from the pot levels 1–4 evaluate. When the pot falls below
   * the sum of slices the app warns instead of shrinking them silently. */
  assignedCents: number;
  /** Month the user hopes to reach the goal (`YYYY-MM`). Informative only:
   * it feeds the suggested monthly pace and never blocks anything. */
  dueMonthKey: string | null;
  /** Archived BY THE USER, never flagged automatically — reaching the
   * target only offers the action. Achieved goals release their assigned
   * slice back to the unassigned pool and leave the level-5 aggregate. */
  achieved: boolean;
  /** ISO 8601 timestamp of the last edit — newest goals list first. */
  updatedAt: string;
}
