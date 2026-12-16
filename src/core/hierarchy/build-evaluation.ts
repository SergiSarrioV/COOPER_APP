/**
 * Assembles the ladder evaluation from the loaded stores in ONE place, so the
 * Escalera screen (`use-hierarchy`) and the home-screen widget (`use-widget-sync`)
 * can never disagree about the current level.
 *
 * This is the derivation that used to live inline in `use-hierarchy`: from the
 * snapshot + Registro it resolves the effective savings, the salary cascade
 * and the essential-expense/invests fallbacks, then feeds `evaluateHierarchy`.
 *
 * It deliberately takes the debts and goals *progress values* already computed
 * (`expensiveDebtCents`, `expensiveDebtProgress`, `goalsProgress`) instead of
 * importing `core/debts` / `core/goals`: those two domains already import
 * `core/hierarchy` (debts uses `projectDebtPayoff`), so importing them back
 * here would close a cycle. The caller passes three trivial pure calls.
 *
 * Pure TypeScript: no react/react-native/expo. Money is integer minor units.
 */

import type { MonthClose, Movement, RecurringMovement } from '../finance';
import { deriveProfile, type DerivedProfile } from './derived-profile';
import { effectiveSavingsCents } from './derived-savings';
import { evaluateHierarchy } from './evaluate-hierarchy';
import { resolveSalary, type ResolvedSalary } from './resolve-salary';
import type { FinancialSnapshot, HierarchyEvaluation } from './types';

export interface BuildHierarchyInput {
  /** The stored snapshot, or null on a fresh install (no baseline yet). */
  snapshot: FinancialSnapshot | null;
  movements: readonly Movement[];
  closes: readonly MonthClose[];
  recurring: readonly RecurringMovement[];
  /** Current month `YYYY-MM`; anchors the salary cascade and the profile. */
  monthKey: string;
  /** Level-1 target in the app currency's minor units. */
  starterCushionTargetCents: number;
  /** Expensive-debt outstanding from the registry (`expensiveOutstandingCents`). */
  expensiveDebtCents: number;
  /** Measured level-2 ratio (`expensiveDebtProgress`), or null when unknown. */
  expensiveDebtProgress: number | null;
  /** Measured level-5 ratio (`goalsLevelProgress`), or null when unknown. */
  goalsProgress: number | null;
}

export interface BuiltHierarchy {
  /** Null until there is a snapshot to evaluate against. */
  evaluation: HierarchyEvaluation | null;
  /** Measured salary/essential-expense profile from the closed months. */
  profile: DerivedProfile;
  /** Effective liquid savings pot (baseline + ledger delta), or 0 without a
   * snapshot — the same pot the goals partition. */
  savingsPoolCents: number;
  /** Net savings the Registro added on top of the baseline (0 without one). */
  ledgerDeltaCents: number;
  /** Salary the ladder evaluated, with its origin (typed/derived/registered). */
  resolvedSalary: ResolvedSalary;
  /** Essential expenses the ladder evaluated (override, else profile). */
  resolvedExpensesCents: number | null;
}

/**
 * Builds the ladder evaluation (and the derived figures the screen also shows)
 * from the loaded stores. See module doc for why debts/goals arrive pre-reduced.
 */
export function buildHierarchy(input: BuildHierarchyInput): BuiltHierarchy {
  const { snapshot, movements, closes, recurring, monthKey } = input;

  const effectiveCents = snapshot ? effectiveSavingsCents(snapshot, movements) : null;
  const profile = deriveProfile(closes, movements, recurring, monthKey);

  // Manual overrides win over the measured profile; the current month's
  // registered nómina is the last rung — the app-wide salary cascade.
  const resolvedSalary = resolveSalary(
    snapshot?.monthlySalaryCents ?? null,
    profile,
    movements,
    monthKey,
  );
  const resolvedExpensesCents =
    snapshot == null ? null : (snapshot.monthlyExpensesCents ?? profile.essentialExpensesCents);
  // Level 4 on automatic: measured contributions decide; nothing measured yet
  // cannot complete the level (an unproven "yes" would be invented).
  const resolvedInvests =
    snapshot == null ? false : (snapshot.investsMonthly ?? profile.investsMonthly ?? false);

  const evaluation =
    snapshot && effectiveCents != null
      ? evaluateHierarchy(
          {
            ...snapshot,
            savingsCents: effectiveCents,
            // The registry is the source of truth for level 2; the snapshot's
            // legacy scalar stops being read once it exists.
            expensiveDebtCents: input.expensiveDebtCents,
            monthlySalaryCents: resolvedSalary.salaryCents,
            monthlyExpensesCents: resolvedExpensesCents,
            investsMonthly: resolvedInvests,
          },
          {
            starterCushionTargetCents: input.starterCushionTargetCents,
            expensiveDebtProgress: input.expensiveDebtProgress,
            goalsProgress: input.goalsProgress,
          },
        )
      : null;

  const ledgerDeltaCents =
    snapshot != null && effectiveCents != null ? effectiveCents - snapshot.savingsCents : 0;

  return {
    evaluation,
    profile,
    savingsPoolCents: effectiveCents ?? 0,
    ledgerDeltaCents,
    resolvedSalary,
    resolvedExpensesCents,
  };
}
