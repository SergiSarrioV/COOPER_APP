/**
 * Persistence for the finance domain (movements log + budgets + recurring
 * templates).
 *
 * Same corruption policy as hierarchy-repository: reads never throw — invalid
 * entries are dropped so the app degrades to an empty log instead of crashing.
 */

import Storage from 'expo-sqlite/kv-store';

import {
  isKnownCategory,
  monthKeyOf,
  pendingInstances,
  type AutoBudgetConfig,
  type Budget,
  type MonthClose,
  type Movement,
  type MovementStatus,
  type MovementType,
  type RecurringMovement,
} from '@/core/finance';
import { todayISO } from '@/utils/dates';

const MOVEMENTS_KEY = 'cooper.finance.movements.v1';
const BUDGETS_KEY = 'cooper.finance.budgets.v1';
const RECURRING_KEY = 'cooper.finance.recurring.v1';
const CLOSES_KEY = 'cooper.finance.monthCloses.v1';
const AUTO_BUDGET_KEY = 'cooper.finance.autoBudget.v1';

let idCounter = 0;

/** Unique id for a new movement (time-ordered, collision-safe on-device). */
export function createMovementId(): string {
  idCounter += 1;
  return `mv-${Date.now().toString(36)}-${idCounter.toString(36)}`;
}

/** Unique id for a new recurring template. */
export function createRecurringId(): string {
  idCounter += 1;
  return `rc-${Date.now().toString(36)}-${idCounter.toString(36)}`;
}

export async function loadMovements(): Promise<Movement[]> {
  const entries = await loadArray(MOVEMENTS_KEY, isMovement);
  return entries
    .map(normalizeMovement)
    .sort((a, b) => (a.dateISO < b.dateISO ? 1 : a.dateISO > b.dateISO ? -1 : 0));
}

/** Inserts or replaces (by id) one movement. */
export async function saveMovement(movement: Movement): Promise<void> {
  const movements = await loadMovements();
  const next = movements.filter((existing) => existing.id !== movement.id);
  next.push(movement);
  await Storage.setItem(MOVEMENTS_KEY, JSON.stringify(next));
}

export async function deleteMovement(id: string): Promise<void> {
  const movements = await loadMovements();
  await Storage.setItem(MOVEMENTS_KEY, JSON.stringify(movements.filter((m) => m.id !== id)));
}

export async function loadRecurring(): Promise<RecurringMovement[]> {
  return loadArray(RECURRING_KEY, isRecurring);
}

/** Inserts or replaces (by id) one recurring template. */
export async function saveRecurring(recurring: RecurringMovement): Promise<void> {
  const templates = await loadRecurring();
  const next = templates.filter((existing) => existing.id !== recurring.id);
  next.push(recurring);
  await Storage.setItem(RECURRING_KEY, JSON.stringify(next));
}

/**
 * Ends a recurring template: months after `lastMonthKey` stop materializing.
 * Instances already in the log are untouched.
 */
export async function stopRecurring(recurringId: string, lastMonthKey: string): Promise<void> {
  const templates = await loadRecurring();
  const target = templates.find((template) => template.id === recurringId);
  if (target == null) {
    return;
  }
  await saveRecurring({ ...target, endMonthKey: lastMonthKey });
}

/**
 * Materializes every recurring template up to the current month: appends the
 * missing monthly instances to the log and advances `materializedThrough`.
 * Idempotent (deterministic instance ids + the watermark), so callers run it
 * on every screen focus before reading movements.
 */
export async function syncRecurringMovements(): Promise<void> {
  const templates = await loadRecurring();
  if (templates.length === 0) {
    return;
  }

  const todayMonthKey = monthKeyOf(todayISO());
  const movements = await loadMovements();
  const knownIds = new Set(movements.map((movement) => movement.id));

  const created: Movement[] = [];
  const advanced: RecurringMovement[] = templates.map((template) => {
    const instances = pendingInstances(template, todayMonthKey).filter(
      (instance) => !knownIds.has(instance.id),
    );
    created.push(...instances);
    const lastMonthKey =
      template.endMonthKey != null && template.endMonthKey < todayMonthKey
        ? template.endMonthKey
        : todayMonthKey;
    return template.materializedThrough < lastMonthKey
      ? { ...template, materializedThrough: lastMonthKey }
      : template;
  });

  if (created.length > 0) {
    await Storage.setItem(MOVEMENTS_KEY, JSON.stringify([...movements, ...created]));
  }
  await Storage.setItem(RECURRING_KEY, JSON.stringify(advanced));
}

export async function loadBudgets(): Promise<Budget[]> {
  return loadArray(BUDGETS_KEY, isBudget);
}

export async function loadAutoBudgetConfigs(): Promise<AutoBudgetConfig[]> {
  return loadArray(AUTO_BUDGET_KEY, isAutoBudgetConfig);
}

/** Inserts or replaces (by monthKey) one auto-budget filter entry. */
export async function saveAutoBudgetConfig(config: AutoBudgetConfig): Promise<void> {
  const configs = await loadAutoBudgetConfigs();
  const next = configs.filter((existing) => existing.monthKey !== config.monthKey);
  next.push(config);
  await Storage.setItem(AUTO_BUDGET_KEY, JSON.stringify(next));
}

export async function loadMonthCloses(): Promise<MonthClose[]> {
  return loadArray(CLOSES_KEY, isMonthCloseRecord);
}

/** Inserts or replaces (by monthKey) one month close. */
export async function saveMonthClose(close: MonthClose): Promise<void> {
  const closes = await loadMonthCloses();
  const next = closes.filter((existing) => existing.monthKey !== close.monthKey);
  next.push(close);
  await Storage.setItem(CLOSES_KEY, JSON.stringify(next));
}

/**
 * Replaces the whole finance store at once (movements, recurring templates,
 * budgets, month closes and the auto-budget filter). Only the backup restore
 * writes through here.
 */
export async function replaceFinanceStore(data: {
  movements: Movement[];
  recurring: RecurringMovement[];
  budgets: Budget[];
  monthCloses: MonthClose[];
  autoBudgets: AutoBudgetConfig[];
}): Promise<void> {
  await Storage.setItem(MOVEMENTS_KEY, JSON.stringify(data.movements));
  await Storage.setItem(RECURRING_KEY, JSON.stringify(data.recurring));
  await Storage.setItem(BUDGETS_KEY, JSON.stringify(data.budgets));
  await Storage.setItem(CLOSES_KEY, JSON.stringify(data.monthCloses));
  await Storage.setItem(AUTO_BUDGET_KEY, JSON.stringify(data.autoBudgets));
}

/**
 * Wipes the whole finance store (movements, recurring templates, budgets,
 * month closes and the auto-budget filter). Only the full data reset writes
 * through here; an absent key is the empty log, so the app boots fresh
 * afterwards.
 */
export async function clearFinanceStore(): Promise<void> {
  await Promise.all([
    Storage.removeItem(MOVEMENTS_KEY),
    Storage.removeItem(RECURRING_KEY),
    Storage.removeItem(BUDGETS_KEY),
    Storage.removeItem(CLOSES_KEY),
    Storage.removeItem(AUTO_BUDGET_KEY),
  ]);
}

/**
 * Sets the budget for a category+month. `amountCents: null` removes it.
 */
export async function setBudget(
  monthKey: string,
  categoryId: string,
  amountCents: number | null,
): Promise<void> {
  const budgets = await loadBudgets();
  const next = budgets.filter(
    (budget) => !(budget.monthKey === monthKey && budget.categoryId === categoryId),
  );
  if (amountCents != null && amountCents > 0) {
    next.push({ monthKey, categoryId, amountCents });
  }
  await Storage.setItem(BUDGETS_KEY, JSON.stringify(next));
}

async function loadArray<T>(key: string, isValid: (value: unknown) => value is T): Promise<T[]> {
  try {
    const raw = await Storage.getItem(key);
    if (raw == null) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isValid);
  } catch {
    return [];
  }
}

function isNonNegativeIntegerCents(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isMovementType(value: unknown): value is MovementType {
  return value === 'income' || value === 'expense' || value === 'saving';
}

function isMovementStatus(value: unknown): value is MovementStatus {
  return value === 'paid' || value === 'pending';
}

function isMovement(value: unknown): value is Movement {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  // Records written before the Notion-roadmap extension have no `status`;
  // `normalizeMovement` defaults them to 'paid' instead of dropping them.
  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.dateISO === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(candidate.dateISO) &&
    isMovementType(candidate.type) &&
    typeof candidate.categoryId === 'string' &&
    isKnownCategory(candidate.categoryId, candidate.type) &&
    typeof candidate.concept === 'string' &&
    isNonNegativeIntegerCents(candidate.amountCents) &&
    (candidate.status === undefined || isMovementStatus(candidate.status)) &&
    (candidate.recurringId === undefined ||
      (typeof candidate.recurringId === 'string' && candidate.recurringId.length > 0)) &&
    (candidate.debtId === undefined ||
      (typeof candidate.debtId === 'string' && candidate.debtId.length > 0))
  );
}

function isRecurring(value: unknown): value is RecurringMovement {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    isMovementType(candidate.type) &&
    typeof candidate.categoryId === 'string' &&
    isKnownCategory(candidate.categoryId, candidate.type) &&
    typeof candidate.concept === 'string' &&
    isNonNegativeIntegerCents(candidate.amountCents) &&
    candidate.amountCents > 0 &&
    typeof candidate.startISO === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(candidate.startISO) &&
    (candidate.endMonthKey === null ||
      (typeof candidate.endMonthKey === 'string' && /^\d{4}-\d{2}$/.test(candidate.endMonthKey))) &&
    typeof candidate.materializedThrough === 'string' &&
    /^\d{4}-\d{2}$/.test(candidate.materializedThrough) &&
    (candidate.debtId === undefined ||
      (typeof candidate.debtId === 'string' && candidate.debtId.length > 0))
  );
}

function normalizeMovement(movement: Movement & { status?: MovementStatus }): Movement {
  return { ...movement, status: movement.status ?? 'paid' };
}

function isMonthCloseRecord(value: unknown): value is MonthClose {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.monthKey === 'string' &&
    /^\d{4}-\d{2}$/.test(candidate.monthKey) &&
    typeof candidate.closedAt === 'string' &&
    !Number.isNaN(Date.parse(candidate.closedAt)) &&
    isNonNegativeIntegerCents(candidate.savedCents) &&
    (candidate.movementId === null ||
      (typeof candidate.movementId === 'string' && candidate.movementId.length > 0))
  );
}

function isAutoBudgetConfig(value: unknown): value is AutoBudgetConfig {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.monthKey === 'string' &&
    /^\d{4}-\d{2}$/.test(candidate.monthKey) &&
    Array.isArray(candidate.categoryIds) &&
    candidate.categoryIds.every(
      (categoryId) => typeof categoryId === 'string' && isKnownCategory(categoryId, 'expense'),
    )
  );
}

function isBudget(value: unknown): value is Budget {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.monthKey === 'string' &&
    /^\d{4}-\d{2}$/.test(candidate.monthKey) &&
    typeof candidate.categoryId === 'string' &&
    isNonNegativeIntegerCents(candidate.amountCents) &&
    candidate.amountCents > 0
  );
}
