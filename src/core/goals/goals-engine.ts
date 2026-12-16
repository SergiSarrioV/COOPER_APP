/**
 * Personal goals — envelope aggregation engine for the ladder's level 5.
 *
 * Pure and deterministic. Honesty rules (app-wide "no invented numbers"):
 * - `assignedCents` is a VISUAL partition of the existing liquid savings
 *   pot: sums clamp negatives defensively but never touch levels 1–4.
 * - When the pot falls below what the user assigned, the gap is surfaced
 *   (overAssignedCents) instead of silently shrinking assignments — a
 *   chosen value never changes on its own.
 * - The level-5 aggregate only exists with at least one active goal whose
 *   target is positive; per-goal funding is capped at its own target so one
 *   over-assigned goal can never inflate the others.
 * - Achieved goals are archived by the user, release their slice, and leave
 *   every aggregate.
 */

import type { Goal } from './types';

const MONTH_KEY_RE = /^(\d{4})-(\d{2})$/;

function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/** Goals still being pursued, in registry order. */
export function activeGoals(goals: readonly Goal[]): Goal[] {
  return goals.filter((goal) => !goal.achieved);
}

/** One goal's funding, derived from its own envelope. */
export interface GoalProgress {
  /** Funded ratio in [0, 1], or null when the target is not positive — a
   * ratio over nothing would be an invented number. */
  ratio: number | null;
  /** What is still missing toward the target, in cents (never negative). */
  remainingCents: number;
}

/**
 * One goal's funded ratio and remaining amount. Negative assignments are
 * treated as 0; over-assignment clamps the ratio at 1 (the extra money is
 * real, but this goal only needs its target).
 */
export function goalProgress(goal: Goal): GoalProgress {
  const assigned = Math.max(0, goal.assignedCents);
  return {
    ratio: goal.targetCents <= 0 ? null : clamp01(assigned / goal.targetCents),
    remainingCents: Math.max(0, goal.targetCents - assigned),
  };
}

/**
 * Σ assigned over the ACTIVE goals only: achieved goals release their slice
 * back to the unassigned pool the moment the user archives them.
 */
export function assignedTotalCents(goals: readonly Goal[]): number {
  let total = 0;
  for (const goal of goals) {
    if (!goal.achieved) {
      total += Math.max(0, goal.assignedCents);
    }
  }
  return total;
}

/**
 * What remains of the savings pot after the active envelopes, in cents.
 * Never negative — when assignments exceed the pot, the gap is reported by
 * overAssignedCents instead.
 */
export function unassignedSavingsCents(goals: readonly Goal[], poolCents: number): number {
  return Math.max(0, Math.max(0, poolCents) - assignedTotalCents(goals));
}

/**
 * How far the assignments exceed the savings pot, in cents — the honesty
 * warning when savings fall below what the user earmarked. Assignments are
 * NEVER reduced silently; the user resolves the gap.
 */
export function overAssignedCents(goals: readonly Goal[], poolCents: number): number {
  return Math.max(0, assignedTotalCents(goals) - Math.max(0, poolCents));
}

/**
 * Aggregate level-5 ratio: Σ min(assigned, target) / Σ target over the
 * active goals with a positive target. Null when there are none — the ring
 * then keeps its indeterminate pin. The per-goal min stops an over-assigned
 * goal from inflating the ones still unfunded.
 */
export function goalsLevelProgress(goals: readonly Goal[]): number | null {
  let funded = 0;
  let target = 0;
  for (const goal of goals) {
    if (goal.achieved || goal.targetCents <= 0) {
      continue;
    }
    target += goal.targetCents;
    funded += Math.min(Math.max(0, goal.assignedCents), goal.targetCents);
  }
  if (target <= 0) {
    return null;
  }
  return clamp01(funded / target);
}

/** What the Dashboard's personal-goals card summarizes. */
export interface GoalsSummary {
  /** Active goals with a positive target, most funded first (registry order
   * breaks ties) — the caller caps how many it lists. */
  goals: Goal[];
  /** Σ min(assigned, target): how much of the combined target is covered.
   * The per-goal min keeps one over-assigned goal from covering another's
   * gap (same honesty rule as the level-5 aggregate). */
  coveredCents: number;
  /** Σ target of those goals. */
  targetCents: number;
  /** covered / target in [0, 1], or null with nothing to measure. */
  ratio: number | null;
}

/**
 * Aggregate view of the active goals for the Dashboard card. Same population
 * as `goalsLevelProgress` (active, positive target) so the two surfaces can
 * never disagree; this one also carries the amounts and the sorted list.
 */
export function goalsSummary(goals: readonly Goal[]): GoalsSummary {
  const measurable = goals.filter((goal) => !goal.achieved && goal.targetCents > 0);
  let coveredCents = 0;
  let targetCents = 0;
  for (const goal of measurable) {
    targetCents += goal.targetCents;
    coveredCents += Math.min(Math.max(0, goal.assignedCents), goal.targetCents);
  }
  const byFundedDesc = [...measurable].sort(
    (a, b) => (goalProgress(b).ratio ?? 0) - (goalProgress(a).ratio ?? 0),
  );
  return {
    goals: byFundedDesc,
    coveredCents,
    targetCents,
    ratio: targetCents > 0 ? clamp01(coveredCents / targetCents) : null,
  };
}

/** Suggested saving rhythm toward a goal's deadline. */
export interface GoalPace {
  /** Months available to act in, deadline month included (due == from → 1). */
  monthsLeft: number;
  /** Ceil(remaining / monthsLeft): saving this much each month reaches the
   * target by the deadline. */
  neededMonthlyCents: number;
}

/** Month arithmetic on the key itself; no Date, so no timezone surprises. */
function monthIndexOf(monthKey: string): number | null {
  const match = monthKey.match(MONTH_KEY_RE);
  if (match == null) {
    return null;
  }
  return Number(match[1]) * 12 + (Number(match[2]) - 1);
}

/**
 * The monthly amount that reaches the goal by its deadline, mirroring
 * projectDebtPayoff's inclusive month semantics. Null when there is nothing
 * honest to suggest: the goal is achieved, has no deadline, either month
 * key is malformed, nothing remains, or the deadline is already past.
 */
export function goalPace(goal: Goal, fromMonthKey: string): GoalPace | null {
  if (goal.achieved || goal.dueMonthKey == null) {
    return null;
  }
  const { remainingCents } = goalProgress(goal);
  if (remainingCents <= 0) {
    return null;
  }
  const due = monthIndexOf(goal.dueMonthKey);
  const from = monthIndexOf(fromMonthKey);
  if (due == null || from == null || due < from) {
    return null;
  }
  const monthsLeft = due - from + 1;
  return {
    monthsLeft,
    neededMonthlyCents: Math.ceil(remainingCents / monthsLeft),
  };
}
