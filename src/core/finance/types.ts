/**
 * Personal-finance domain — movements, categories and budgets.
 *
 * Mirrors the classic personal-finance spreadsheet workflow: the movements log (Registro)
 * is the single source of truth; category catalogs are the validated lists;
 * the dashboard only derives from here. The Notion-roadmap extension adds
 * savings as a movement type, fixed/variable expense groups, and a per-
 * transaction paid/pending status.
 *
 * Pure TypeScript: no react, react-native, or expo imports. Money is integer cents.
 */

/** Notion's "Tipo de Operación" translated: Ingresos / Gastos / Ahorros. */
export type MovementType = 'income' | 'expense' | 'saving';

/** Notion's "Estado" per transaction. */
export type MovementStatus = 'paid' | 'pending';

/** One row of the Registro: a single transaction. */
export interface Movement {
  id: string;
  /** ISO `YYYY-MM-DD`. The month (`YYYY-MM`) is derived, never stored. */
  dateISO: string;
  type: MovementType;
  /** Must reference an id from `CATEGORIES` of the same `type`. */
  categoryId: string;
  /** Free-text description of the transaction. */
  concept: string;
  /** Always positive; the sign is implied by `type`. */
  amountCents: number;
  /** Pending = committed but not paid yet. Totals include both. */
  status: MovementStatus;
  /** Present when the movement is an instance of a recurring template. */
  recurringId?: string;
  /** Present when this expense pays one of the Escalera's debts. The link
   * is informative — the debt's typed outstanding NEVER changes on its own
   * (see the debts engine's paid-since-update derivation). A dangling id
   * (debt deleted later) is tolerated everywhere and simply not shown. */
  debtId?: string;
}

/** Notion's fixed-vs-variable split, kept as catalog metadata. */
export type ExpenseGroup = 'fixed' | 'variable';

/** Catalog entry ("Listas Validadas"). Display names live in i18n. */
export interface Category {
  id: string;
  type: MovementType;
  /** Only expense categories carry a group. */
  group?: ExpenseGroup;
}

/**
 * The validated category lists. New categories are added HERE first
 * (plus their `finance.categories.<id>` key in both locale files).
 */
export const CATEGORIES: readonly Category[] = [
  { id: 'salario', type: 'income' },
  { id: 'negocio', type: 'income' },
  { id: 'inversiones', type: 'income' },
  { id: 'otrosIngresos', type: 'income' },
  { id: 'vivienda', type: 'expense', group: 'fixed' },
  { id: 'servicios', type: 'expense', group: 'fixed' },
  { id: 'educacion', type: 'expense', group: 'fixed' },
  { id: 'deuda', type: 'expense', group: 'fixed' },
  { id: 'alimentacion', type: 'expense', group: 'variable' },
  { id: 'transporte', type: 'expense', group: 'variable' },
  { id: 'ocio', type: 'expense', group: 'variable' },
  { id: 'salud', type: 'expense', group: 'variable' },
  { id: 'otrosGastos', type: 'expense', group: 'variable' },
  { id: 'ahorro', type: 'saving' },
  { id: 'inversionAhorro', type: 'saving' },
  { id: 'retiroAhorro', type: 'saving' },
] as const;

/**
 * Saving category that takes money back OUT of the savings pool. Its
 * movements subtract in every savings total (month, period, series), so the
 * app's savings figures are always net.
 */
export const SAVING_WITHDRAWAL_CATEGORY_ID = 'retiroAhorro';

/**
 * Saving categories that hold liquid money — the pool the ladder's cushion
 * and emergency fund measure. Investment is level 4 of the methodology and
 * stays out.
 */
export const LIQUID_SAVING_CATEGORY_IDS: readonly string[] = ['ahorro', 'retiroAhorro'];

/**
 * Saving category that counts as a contribution to the future — the signal
 * the ladder's level 4 is derived from when the user leaves it on automatic.
 */
export const INVESTMENT_SAVING_CATEGORY_ID = 'inversionAhorro';

/**
 * Expense categories that count as essential — what the user would still
 * have to pay if income stopped, which is what the emergency fund must
 * cover. Lifestyle spend (ocio) and the one-off catch-all (otrosGastos)
 * stay out so they never inflate the level-3 target.
 */
export const ESSENTIAL_EXPENSE_CATEGORY_IDS: readonly string[] = [
  'vivienda',
  'servicios',
  'educacion',
  'deuda',
  'alimentacion',
  'transporte',
  'salud',
];

/** Income category holding the nómina — what salary-based rules read. */
export const SALARY_INCOME_CATEGORY_ID = 'salario';

/** Expense category for debt payments — the one that offers linking the
 * movement to an Escalera debt. Essential: quotas keep arriving even if
 * income stops, so the emergency fund must cover them, and in 50/30/20
 * minimum payments are needs. */
export const DEBT_EXPENSE_CATEGORY_ID = 'deuda';

/** Amount of a saving movement signed for totals: withdrawals subtract. */
export function signedSavingCents(movement: Movement): number {
  const amount = Math.max(0, movement.amountCents);
  return movement.categoryId === SAVING_WITHDRAWAL_CATEGORY_ID ? -amount : amount;
}

export function categoriesOfType(type: MovementType): Category[] {
  return CATEGORIES.filter((category) => category.type === type);
}

export function isKnownCategory(categoryId: string, type: MovementType): boolean {
  return CATEGORIES.some((category) => category.id === categoryId && category.type === type);
}

/** Budgeted amount for one category in one month ("Ppto"). */
export interface Budget {
  /** `YYYY-MM`. */
  monthKey: string;
  categoryId: string;
  amountCents: number;
}

/** Budget-vs-real line for one category in the selected month. */
export interface CategorySummary {
  categoryId: string;
  /** Total actually moved this month ("Real"). */
  actualCents: number;
  /** Budget for this month ("Ppto"), or null when none is set. */
  budgetCents: number | null;
  /**
   * actual − budget. Positive = over budget, negative = margin left.
   * Null when no budget is set.
   */
  deviationCents: number | null;
}

/** Global budget usage of the month (only budgeted categories count). */
export interface BudgetUsage {
  budgetedCents: number;
  /** Spend within budgeted categories. */
  spentCents: number;
  /** Rounded 0–N (can exceed 100), or null when nothing is budgeted. */
  percent: number | null;
}

/** Pending (unpaid) movements of the month. */
export interface PendingSummary {
  count: number;
  amountCents: number;
}

/** Everything the dashboard needs for one month. */
export interface MonthSummary {
  monthKey: string;
  incomeCents: number;
  expenseCents: number;
  savingsCents: number;
  /** income − expense (kept for continuity). */
  balanceCents: number;
  /** Notion's "Dinero Restante": income − expense − savings. */
  remainingCents: number;
  /** Fixed expense categories (budget table), sorted by actual desc. */
  fixedExpenses: CategorySummary[];
  /** Variable expense categories (budget table), sorted by actual desc. */
  variableExpenses: CategorySummary[];
  /** Income categories with activity, sorted by actual desc. */
  incomes: CategorySummary[];
  /** Saving categories with activity, sorted by actual desc. */
  savings: CategorySummary[];
  budgetUsage: BudgetUsage;
  pending: PendingSummary;
  /** Expense categories currently over their budget. */
  overBudgetCategoryIds: string[];
}
