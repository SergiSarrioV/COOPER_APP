/**
 * Savings-hierarchy methodology — domain types.
 *
 * Pure TypeScript: no react, react-native, or expo imports (see docs/ARCHITECTURE.md).
 * All money amounts are integer cents (€1.234,56 → 123456).
 */

/** The five levels of the methodology, in order. */
export const LEVEL_IDS = [
  'starterCushion',
  'expensiveDebts',
  'emergencyFund',
  'future',
  'goals',
] as const;

export type LevelId = (typeof LEVEL_IDS)[number];

/** Everything the engine needs to know about the user's finances. */
export interface FinancialSnapshot {
  /**
   * Essential monthly expenses, in cents — a MANUAL OVERRIDE since the
   * derived profile exists: null means "use the median of my closed months"
   * (core/hierarchy/derived-profile). A number always wins over the derived
   * value, so nothing changes silently under users who typed one.
   */
  monthlyExpensesCents: number | null;
  /** Liquid savings available (one pool: cushion + emergency fund), in cents. */
  savingsCents: number;
  /** Outstanding expensive debt (> 8% APR: cards, personal loans), in cents. */
  expensiveDebtCents: number;
  /**
   * Net monthly salary, in cents — a manual override like
   * `monthlyExpensesCents`: null falls back to the derived profile (median
   * of closes, else the recurring nómina), and only then to "unknown".
   */
  monthlySalaryCents: number | null;
  /** Monthly amount devoted to paying off the expensive debt, in cents; null
   * when the user has not provided it. */
  debtMonthlyPaymentCents: number | null;
  /**
   * Whether the user contributes periodically to retirement/investment — a
   * MANUAL OVERRIDE since the derived profile: null means "measure it from
   * my closed months" (Investment contributions in the recent closes). A
   * stored boolean always wins, so the switch never moves under a user who
   * set it — payroll contributions the Registro cannot see need the forced
   * "yes", and "deliberately off" must survive any measured signal.
   */
  investsMonthly: boolean | null;
  /** ISO 8601 timestamp of the last edit. */
  updatedAt: string;
  /**
   * ISO 8601 timestamp of the last edit of `savingsCents` — the anchor for
   * the ledger-derived savings delta. Editing any OTHER field must not move
   * it, or the Registro savings accumulated since the last baseline edit
   * would silently vanish from the ladder. Absent/null on snapshots saved
   * before this field existed: fall back to `updatedAt`.
   */
  savingsAnchorAt?: string | null;
}

export type LevelState = 'completed' | 'current' | 'locked';

export interface LevelStatus {
  id: LevelId;
  /** 1-based position in the hierarchy. */
  index: number;
  state: LevelState;
  /**
   * Completion ratio in [0, 1], or null when the level has no measurable
   * progress (expensive debts without a known starting total, goals).
   */
  progress: number | null;
  /** Money target of the level in cents, or null when not money-based. */
  targetCents: number | null;
  /** Cents still missing to complete the level, or null when not money-based. */
  remainingCents: number | null;
}

export interface HierarchyEvaluation {
  /** All five levels, in methodology order. */
  levels: LevelStatus[];
  /** The level the user should focus on now (first non-completed). */
  currentLevelId: LevelId;
}

/** Level 1 target: €1,000 starter cushion. */
export const STARTER_CUSHION_TARGET_CENTS = 100_000;

/** Level 3 target: months of essential expenses the emergency fund must cover. */
export const EMERGENCY_FUND_MONTHS = 6;
