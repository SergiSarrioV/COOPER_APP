/**
 * Savings-hierarchy methodology — evaluation engine.
 *
 * Pure and deterministic: derives the status of the five levels from a
 * FinancialSnapshot. No side effects, no framework imports.
 */

import {
  EMERGENCY_FUND_MONTHS,
  STARTER_CUSHION_TARGET_CENTS,
  type FinancialSnapshot,
  type HierarchyEvaluation,
  type LevelId,
  type LevelStatus,
} from './types';

/** Completion data for a level, before hierarchy position is resolved. */
interface LevelResult {
  id: LevelId;
  completed: boolean;
  progress: number | null;
  targetCents: number | null;
  remainingCents: number | null;
}

function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/** Defensive: negative money inputs are treated as 0. */
function clampCents(cents: number): number {
  return Math.max(0, cents);
}

function evaluateStarterCushion(
  savingsCents: number,
  targetCents: number = STARTER_CUSHION_TARGET_CENTS,
): LevelResult {
  return {
    id: 'starterCushion',
    completed: savingsCents >= targetCents,
    progress: clamp01(savingsCents / targetCents),
    targetCents,
    remainingCents: Math.max(0, targetCents - savingsCents),
  };
}

function evaluateExpensiveDebts(
  expensiveDebtCents: number,
  measuredProgress: number | null,
): LevelResult {
  const completed = expensiveDebtCents <= 0;
  return {
    id: 'expensiveDebts',
    completed,
    // Only the debts registry can supply a measurable ratio (paid/original,
    // and only when every expensive debt knows its original total); without
    // it, pending debt has no honest percentage.
    progress: completed ? 1 : measuredProgress == null ? null : clamp01(measuredProgress),
    targetCents: null,
    remainingCents: completed ? null : expensiveDebtCents,
  };
}

function evaluateEmergencyFund(
  savingsCents: number,
  monthlyExpensesCents: number,
): LevelResult {
  if (monthlyExpensesCents <= 0) {
    return {
      id: 'emergencyFund',
      completed: false,
      progress: null,
      targetCents: null,
      remainingCents: null,
    };
  }
  const targetCents = EMERGENCY_FUND_MONTHS * monthlyExpensesCents;
  return {
    id: 'emergencyFund',
    completed: savingsCents >= targetCents,
    progress: clamp01(savingsCents / targetCents),
    targetCents,
    remainingCents: Math.max(0, targetCents - savingsCents),
  };
}

function evaluateFuture(investsMonthly: boolean): LevelResult {
  return {
    id: 'future',
    completed: investsMonthly,
    progress: investsMonthly ? 1 : 0,
    targetCents: null,
    remainingCents: null,
  };
}

function evaluateGoals(measuredProgress: number | null): LevelResult {
  return {
    id: 'goals',
    // Never completed: there can always be another goal, so the ladder
    // always has a current level to point at.
    completed: false,
    // Only the goals registry can supply a measurable ratio (funded/target
    // over the active goals with a positive target); without it, the level
    // has no honest percentage.
    progress: measuredProgress == null ? null : clamp01(measuredProgress),
    targetCents: null,
    remainingCents: null,
  };
}

export interface EvaluateHierarchyOptions {
  /**
   * Starter-cushion target in minor units of the app currency. Defaults to
   * the methodology's original €1,000 (see core/currency for per-currency
   * equivalents).
   */
  starterCushionTargetCents?: number;
  /**
   * Measured level-2 ratio from the debts registry (core/debts:
   * expensiveDebtProgress), or null/absent when no honest ratio exists —
   * the level then keeps its indeterminate pin on the ring.
   */
  expensiveDebtProgress?: number | null;
  /**
   * Measured level-5 ratio from the goals registry (core/goals:
   * goalsLevelProgress), or null/absent when no honest ratio exists —
   * the level then keeps its indeterminate pin on the ring.
   */
  goalsProgress?: number | null;
}

/**
 * Evaluates the five methodology levels from a financial snapshot.
 *
 * Each level's completion is judged on its own criterion, independently of
 * earlier levels; the first non-completed level (in methodology order) is
 * 'current' and every other non-completed level is 'locked'.
 */
export function evaluateHierarchy(
  snapshot: FinancialSnapshot,
  options: EvaluateHierarchyOptions = {},
): HierarchyEvaluation {
  const savingsCents = clampCents(snapshot.savingsCents);
  const expensiveDebtCents = clampCents(snapshot.expensiveDebtCents);
  // Null = no manual value and nothing derived yet: the emergency fund then
  // has no honest target (evaluateEmergencyFund treats 0 as "unknown").
  const monthlyExpensesCents = clampCents(snapshot.monthlyExpensesCents ?? 0);

  const results: LevelResult[] = [
    evaluateStarterCushion(savingsCents, options.starterCushionTargetCents),
    evaluateExpensiveDebts(expensiveDebtCents, options.expensiveDebtProgress ?? null),
    evaluateEmergencyFund(savingsCents, monthlyExpensesCents),
    // Null = automatic with nothing measured yet: an unproven contribution
    // cannot complete the level (the hooks inject the resolved value).
    evaluateFuture(snapshot.investsMonthly ?? false),
    evaluateGoals(options.goalsProgress ?? null),
  ];

  // 'goals' is never completed, so a current level always exists.
  const currentLevelId = results.find((result) => !result.completed)!.id;

  const levels: LevelStatus[] = results.map((result, position) => ({
    id: result.id,
    index: position + 1,
    state: result.completed
      ? 'completed'
      : result.id === currentLevelId
        ? 'current'
        : 'locked',
    progress: result.progress,
    targetCents: result.targetCents,
    remainingCents: result.remainingCents,
  }));

  return { levels, currentLevelId };
}
