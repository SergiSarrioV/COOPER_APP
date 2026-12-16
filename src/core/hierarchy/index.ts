/** Public API of the savings-hierarchy domain engine. */

export * from './types';
export { evaluateHierarchy } from './evaluate-hierarchy';
export {
  buildHierarchy,
  type BuildHierarchyInput,
  type BuiltHierarchy,
} from './build-evaluation';
export { ladderRingPercent, ladderRingSegments, type RingSegment } from './ring';
export { effectiveSavingsCents, ledgerSavingsCents, savingsAnchorDayISO } from './derived-savings';
export {
  deriveProfile,
  INVESTS_WINDOW,
  PROFILE_MEDIAN_WINDOW,
  type DerivedProfile,
  type SalarySource,
} from './derived-profile';
export {
  resolveSalary,
  type ResolvedSalary,
  type ResolvedSalaryOrigin,
} from './resolve-salary';
export {
  SAVINGS_GOAL_RATE,
  savingsGoalForSalary,
  savingsGoalProgress,
  projectDebtPayoff,
  type SavingsGoal,
  type SavingsGoalProgress,
  type DebtPayoffProjection,
} from './projections';
