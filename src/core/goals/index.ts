/** Public API of the personal-goals domain engine. */

export type { Goal } from './types';
export {
  activeGoals,
  assignedTotalCents,
  goalPace,
  goalProgress,
  goalsLevelProgress,
  goalsSummary,
  overAssignedCents,
  unassignedSavingsCents,
  type GoalPace,
  type GoalProgress,
  type GoalsSummary,
} from './goals-engine';
