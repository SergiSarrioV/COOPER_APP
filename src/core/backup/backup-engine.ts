/**
 * Backup engine — build, serialize, parse and summarize backup files.
 *
 * Parsing is strict and never throws: any structural problem yields a typed
 * error instead. Valid entries are rebuilt field by field so stray keys from
 * a hand-edited file never leak into the app (same policy as the data-layer
 * repositories, which re-validate on every read as a second line of defense).
 */

import { isCurrencyCode } from '../currency';
import type { Debt } from '../debts';
import { isFxCurrency } from '../fx';
import type { Goal } from '../goals';
import {
  isKnownCategory,
  type AutoBudgetConfig,
  type Budget,
  type MonthClose,
  type Movement,
  type MovementStatus,
  type MovementType,
  type RecurringMovement,
} from '../finance';
import type { FinancialSnapshot } from '../hierarchy';
import { isLanguagePreference } from '../language';
import {
  BACKUP_APP_ID,
  BACKUP_SCHEMA_VERSION,
  type BackupFile,
  type BackupPayload,
  type BackupPreview,
  type BackupSettings,
  type ParseBackupResult,
} from './types';

const DATE_ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_KEY_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Stamps a payload as a versioned backup file. */
export function createBackupFile(payload: BackupPayload, exportedAtISO: string): BackupFile {
  return {
    app: BACKUP_APP_ID,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: exportedAtISO,
    ...payload,
  };
}

/** Pretty-printed so the file stays inspectable by the user. */
export function serializeBackup(file: BackupFile): string {
  return JSON.stringify(file, null, 2);
}

/** `cooper-backup-2026-07-10.json` — brand-neutral across both languages. */
export function backupFileName(dateISO: string): string {
  return `cooper-backup-${dateISO}.json`;
}

export function parseBackup(raw: string): ParseBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, reason: 'invalidJson' };
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { ok: false, reason: 'notCooperBackup' };
  }
  const candidate = parsed as Record<string, unknown>;
  if (candidate.app !== BACKUP_APP_ID) {
    return { ok: false, reason: 'notCooperBackup' };
  }
  if (candidate.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return { ok: false, reason: 'unsupportedVersion' };
  }
  if (
    typeof candidate.exportedAt !== 'string' ||
    !Array.isArray(candidate.movements) ||
    !Array.isArray(candidate.recurring) ||
    !Array.isArray(candidate.budgets)
  ) {
    return { ok: false, reason: 'invalidShape' };
  }

  const movements = rebuildAll(candidate.movements, rebuildMovement);
  const recurring = rebuildAll(candidate.recurring, rebuildRecurring);
  const budgets = rebuildAll(candidate.budgets, rebuildBudget);
  const settings = rebuildSettings(candidate.settings);
  const hierarchySnapshot = rebuildSnapshot(candidate.hierarchySnapshot);
  // Files from before the monthly close have no key: they default to empty.
  const monthCloses =
    candidate.monthCloses === undefined
      ? []
      : Array.isArray(candidate.monthCloses)
        ? rebuildAll(candidate.monthCloses, rebuildMonthClose)
        : null;
  // Files from before the debts registry have no key: null keeps the
  // on-device store unmigrated so the scalar→list seeding re-runs.
  // `undefined` = invalid (rejects the file), like settings and the snapshot.
  let debts: Debt[] | null | undefined;
  if (candidate.debts == null) {
    debts = null;
  } else if (Array.isArray(candidate.debts)) {
    debts = rebuildAll(candidate.debts, rebuildDebt) ?? undefined;
  } else {
    debts = undefined;
  }
  // Files from before personal goals carry no key: the parsed backup then
  // carries none either (round-trip losslessness); restore treats absent and
  // null alike by clearing the on-device store. Junk rejects the file.
  let goals: Goal[] | null | undefined;
  let goalsValid = true;
  if (candidate.goals === undefined) {
    goals = undefined;
  } else if (candidate.goals === null) {
    goals = null;
  } else if (Array.isArray(candidate.goals)) {
    const rebuiltGoals = rebuildAll(candidate.goals, rebuildGoal);
    if (rebuiltGoals === null) {
      goalsValid = false;
    } else {
      goals = rebuiltGoals;
    }
  } else {
    goalsValid = false;
  }
  // Files from before the auto-budget filter carry no key: same absent /
  // null / list / junk policy as goals (absence round-trips, junk rejects).
  let autoBudgets: AutoBudgetConfig[] | null | undefined;
  let autoBudgetsValid = true;
  if (candidate.autoBudgets === undefined) {
    autoBudgets = undefined;
  } else if (candidate.autoBudgets === null) {
    autoBudgets = null;
  } else if (Array.isArray(candidate.autoBudgets)) {
    const rebuiltConfigs = rebuildAll(candidate.autoBudgets, rebuildAutoBudgetConfig);
    if (rebuiltConfigs === null) {
      autoBudgetsValid = false;
    } else {
      autoBudgets = rebuiltConfigs;
    }
  } else {
    autoBudgetsValid = false;
  }
  if (
    movements === null ||
    recurring === null ||
    budgets === null ||
    settings === undefined ||
    hierarchySnapshot === undefined ||
    monthCloses === null ||
    debts === undefined ||
    !goalsValid ||
    !autoBudgetsValid
  ) {
    return { ok: false, reason: 'invalidShape' };
  }

  return {
    ok: true,
    backup: {
      app: BACKUP_APP_ID,
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: candidate.exportedAt,
      movements,
      recurring,
      budgets,
      settings,
      hierarchySnapshot,
      monthCloses,
      debts,
      ...(goals !== undefined ? { goals } : {}),
      ...(autoBudgets !== undefined ? { autoBudgets } : {}),
    },
  };
}

/**
 * Restoring is all-or-nothing, so unlike the repositories (which drop invalid
 * entries to keep the app booting) a single invalid entry rejects the file:
 * silently dropping movements during a restore would be data loss.
 */
function rebuildAll<T>(entries: unknown[], rebuild: (value: unknown) => T | null): T[] | null {
  const result: T[] = [];
  for (const entry of entries) {
    const rebuilt = rebuild(entry);
    if (rebuilt === null) {
      return null;
    }
    result.push(rebuilt);
  }
  return result;
}

export function backupPreview(backup: BackupFile): BackupPreview {
  let firstDateISO: string | null = null;
  let lastDateISO: string | null = null;
  for (const movement of backup.movements) {
    if (firstDateISO === null || movement.dateISO < firstDateISO) {
      firstDateISO = movement.dateISO;
    }
    if (lastDateISO === null || movement.dateISO > lastDateISO) {
      lastDateISO = movement.dateISO;
    }
  }
  return {
    exportedAt: backup.exportedAt,
    movementCount: backup.movements.length,
    recurringCount: backup.recurring.length,
    budgetCount: backup.budgets.length,
    firstDateISO,
    lastDateISO,
    hasSettings: backup.settings !== null,
    hasHierarchySnapshot: backup.hierarchySnapshot !== null,
  };
}

function isNonNegativeIntegerCents(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isOptionalCents(value: unknown): value is number | null | undefined {
  return value == null || isNonNegativeIntegerCents(value);
}

function isMovementType(value: unknown): value is MovementType {
  return value === 'income' || value === 'expense' || value === 'saving';
}

function isMovementStatus(value: unknown): value is MovementStatus {
  return value === 'paid' || value === 'pending';
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function rebuildMovement(value: unknown): Movement | null {
  const candidate = asRecord(value);
  if (candidate === null) {
    return null;
  }
  // Pre-status files (mirrors the repository): missing status defaults to paid.
  const valid =
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.dateISO === 'string' &&
    DATE_ISO_RE.test(candidate.dateISO) &&
    isMovementType(candidate.type) &&
    typeof candidate.categoryId === 'string' &&
    isKnownCategory(candidate.categoryId, candidate.type) &&
    typeof candidate.concept === 'string' &&
    isNonNegativeIntegerCents(candidate.amountCents) &&
    (candidate.status === undefined || isMovementStatus(candidate.status)) &&
    (candidate.recurringId === undefined ||
      (typeof candidate.recurringId === 'string' && candidate.recurringId.length > 0)) &&
    (candidate.debtId === undefined ||
      (typeof candidate.debtId === 'string' && candidate.debtId.length > 0));
  if (!valid) {
    return null;
  }
  const movement: Movement = {
    id: candidate.id as string,
    dateISO: candidate.dateISO as string,
    type: candidate.type as MovementType,
    categoryId: candidate.categoryId as string,
    concept: candidate.concept as string,
    amountCents: candidate.amountCents as number,
    status: (candidate.status as MovementStatus | undefined) ?? 'paid',
  };
  if (candidate.recurringId !== undefined) {
    movement.recurringId = candidate.recurringId as string;
  }
  if (candidate.debtId !== undefined) {
    movement.debtId = candidate.debtId as string;
  }
  return movement;
}

function rebuildRecurring(value: unknown): RecurringMovement | null {
  const candidate = asRecord(value);
  if (candidate === null) {
    return null;
  }
  const valid =
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    isMovementType(candidate.type) &&
    typeof candidate.categoryId === 'string' &&
    isKnownCategory(candidate.categoryId, candidate.type) &&
    typeof candidate.concept === 'string' &&
    isNonNegativeIntegerCents(candidate.amountCents) &&
    candidate.amountCents > 0 &&
    typeof candidate.startISO === 'string' &&
    DATE_ISO_RE.test(candidate.startISO) &&
    (candidate.endMonthKey === null ||
      (typeof candidate.endMonthKey === 'string' && MONTH_KEY_RE.test(candidate.endMonthKey))) &&
    typeof candidate.materializedThrough === 'string' &&
    MONTH_KEY_RE.test(candidate.materializedThrough) &&
    (candidate.debtId === undefined ||
      (typeof candidate.debtId === 'string' && candidate.debtId.length > 0));
  if (!valid) {
    return null;
  }
  const recurring: RecurringMovement = {
    id: candidate.id as string,
    type: candidate.type as MovementType,
    categoryId: candidate.categoryId as string,
    concept: candidate.concept as string,
    amountCents: candidate.amountCents as number,
    startISO: candidate.startISO as string,
    endMonthKey: candidate.endMonthKey as string | null,
    materializedThrough: candidate.materializedThrough as string,
  };
  if (candidate.debtId !== undefined) {
    recurring.debtId = candidate.debtId as string;
  }
  return recurring;
}

function rebuildBudget(value: unknown): Budget | null {
  const candidate = asRecord(value);
  if (candidate === null) {
    return null;
  }
  const valid =
    typeof candidate.monthKey === 'string' &&
    MONTH_KEY_RE.test(candidate.monthKey) &&
    typeof candidate.categoryId === 'string' &&
    isNonNegativeIntegerCents(candidate.amountCents) &&
    candidate.amountCents > 0;
  if (!valid) {
    return null;
  }
  return {
    monthKey: candidate.monthKey as string,
    categoryId: candidate.categoryId as string,
    amountCents: candidate.amountCents as number,
  };
}

function rebuildMonthClose(value: unknown): MonthClose | null {
  const candidate = asRecord(value);
  if (candidate === null) {
    return null;
  }
  const valid =
    typeof candidate.monthKey === 'string' &&
    MONTH_KEY_RE.test(candidate.monthKey) &&
    typeof candidate.closedAt === 'string' &&
    !Number.isNaN(Date.parse(candidate.closedAt)) &&
    isNonNegativeIntegerCents(candidate.savedCents) &&
    (candidate.movementId === null ||
      (typeof candidate.movementId === 'string' && candidate.movementId.length > 0));
  if (!valid) {
    return null;
  }
  return {
    monthKey: candidate.monthKey as string,
    closedAt: candidate.closedAt as string,
    savedCents: candidate.savedCents as number,
    movementId: candidate.movementId as string | null,
  };
}

/** `undefined` = invalid (rejects the file); `null` = legitimately absent. */
function rebuildSettings(value: unknown): BackupSettings | null | undefined {
  if (value === null || value === undefined) {
    return null;
  }
  const candidate = asRecord(value);
  if (candidate === null) {
    return undefined;
  }
  const themeMode = candidate.themeMode;
  const language = candidate.language;
  // Pre-Sprint-10 files have no secondaryCurrency key: it defaults to null.
  const secondaryCurrency = candidate.secondaryCurrency;
  const valid =
    isCurrencyCode(candidate.currency) &&
    (themeMode === 'dark' || themeMode === 'light' || themeMode === 'system') &&
    isLanguagePreference(language) &&
    (secondaryCurrency == null || isFxCurrency(secondaryCurrency));
  if (!valid) {
    return undefined;
  }
  return {
    currency: candidate.currency as BackupSettings['currency'],
    themeMode: themeMode as BackupSettings['themeMode'],
    language: language as BackupSettings['language'],
    secondaryCurrency: isFxCurrency(secondaryCurrency) ? secondaryCurrency : null,
  };
}

/** `undefined` = invalid (rejects the file); `null` = legitimately absent. */
function rebuildSnapshot(value: unknown): FinancialSnapshot | null | undefined {
  if (value === null || value === undefined) {
    return null;
  }
  const candidate = asRecord(value);
  if (candidate === null) {
    return undefined;
  }
  const valid =
    // Optional since the derived profile: null = "use the closes median".
    isOptionalCents(candidate.monthlyExpensesCents) &&
    isNonNegativeIntegerCents(candidate.savingsCents) &&
    isNonNegativeIntegerCents(candidate.expensiveDebtCents) &&
    isOptionalCents(candidate.monthlySalaryCents) &&
    isOptionalCents(candidate.debtMonthlyPaymentCents) &&
    // Tri-state since the derived profile: null = "measure it from closes".
    (candidate.investsMonthly == null || typeof candidate.investsMonthly === 'boolean') &&
    typeof candidate.updatedAt === 'string' &&
    !Number.isNaN(Date.parse(candidate.updatedAt)) &&
    // Optional savings anchor (files predating it carry no key).
    (candidate.savingsAnchorAt == null ||
      (typeof candidate.savingsAnchorAt === 'string' &&
        !Number.isNaN(Date.parse(candidate.savingsAnchorAt))));
  if (!valid) {
    return undefined;
  }
  return {
    monthlyExpensesCents: (candidate.monthlyExpensesCents as number | null | undefined) ?? null,
    savingsCents: candidate.savingsCents as number,
    expensiveDebtCents: candidate.expensiveDebtCents as number,
    monthlySalaryCents: (candidate.monthlySalaryCents as number | null | undefined) ?? null,
    debtMonthlyPaymentCents:
      (candidate.debtMonthlyPaymentCents as number | null | undefined) ?? null,
    investsMonthly: (candidate.investsMonthly as boolean | null | undefined) ?? null,
    updatedAt: candidate.updatedAt as string,
    savingsAnchorAt: (candidate.savingsAnchorAt as string | null | undefined) ?? null,
  };
}

/** Mirrors the debts repository's validation (core cannot import data). */
function rebuildDebt(value: unknown): Debt | null {
  const candidate = asRecord(value);
  if (candidate === null) {
    return null;
  }
  const valid =
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.name === 'string' &&
    isNonNegativeIntegerCents(candidate.outstandingCents) &&
    isOptionalCents(candidate.originalCents) &&
    isOptionalCents(candidate.monthlyPaymentCents) &&
    (candidate.dueMonthKey == null ||
      (typeof candidate.dueMonthKey === 'string' && MONTH_KEY_RE.test(candidate.dueMonthKey))) &&
    typeof candidate.expensive === 'boolean' &&
    typeof candidate.settled === 'boolean' &&
    typeof candidate.updatedAt === 'string' &&
    !Number.isNaN(Date.parse(candidate.updatedAt));
  if (!valid) {
    return null;
  }
  return {
    id: candidate.id as string,
    name: candidate.name as string,
    outstandingCents: candidate.outstandingCents as number,
    originalCents: (candidate.originalCents as number | null | undefined) ?? null,
    monthlyPaymentCents: (candidate.monthlyPaymentCents as number | null | undefined) ?? null,
    dueMonthKey: (candidate.dueMonthKey as string | null | undefined) ?? null,
    expensive: candidate.expensive as boolean,
    settled: candidate.settled as boolean,
    updatedAt: candidate.updatedAt as string,
  };
}

/** Mirrors the finance repository's validation (core cannot import data). */
function rebuildAutoBudgetConfig(value: unknown): AutoBudgetConfig | null {
  const candidate = asRecord(value);
  if (candidate === null) {
    return null;
  }
  const valid =
    typeof candidate.monthKey === 'string' &&
    MONTH_KEY_RE.test(candidate.monthKey) &&
    Array.isArray(candidate.categoryIds) &&
    candidate.categoryIds.every(
      (categoryId) => typeof categoryId === 'string' && isKnownCategory(categoryId, 'expense'),
    );
  if (!valid) {
    return null;
  }
  return {
    monthKey: candidate.monthKey as string,
    categoryIds: candidate.categoryIds as string[],
  };
}

/** Mirrors the goals repository's validation (core cannot import data). */
function rebuildGoal(value: unknown): Goal | null {
  const candidate = asRecord(value);
  if (candidate === null) {
    return null;
  }
  const valid =
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.name === 'string' &&
    isNonNegativeIntegerCents(candidate.targetCents) &&
    isNonNegativeIntegerCents(candidate.assignedCents) &&
    (candidate.dueMonthKey == null ||
      (typeof candidate.dueMonthKey === 'string' && MONTH_KEY_RE.test(candidate.dueMonthKey))) &&
    typeof candidate.achieved === 'boolean' &&
    typeof candidate.updatedAt === 'string' &&
    !Number.isNaN(Date.parse(candidate.updatedAt));
  if (!valid) {
    return null;
  }
  return {
    id: candidate.id as string,
    name: candidate.name as string,
    targetCents: candidate.targetCents as number,
    assignedCents: candidate.assignedCents as number,
    dueMonthKey: (candidate.dueMonthKey as string | null | undefined) ?? null,
    achieved: candidate.achieved as boolean,
    updatedAt: candidate.updatedAt as string,
  };
}
