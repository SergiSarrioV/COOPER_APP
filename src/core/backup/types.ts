/**
 * Backup domain — the versioned export file COOPER produces and restores.
 *
 * The file is the union of every persisted store (movements log, recurring
 * templates, budgets, app settings, hierarchy snapshot). `schemaVersion`
 * exists so future shapes can migrate old files instead of rejecting them.
 *
 * Pure TypeScript: no react, react-native, or expo imports. Money is integer cents.
 */

import type { CurrencyCode } from '../currency';
import type { Debt } from '../debts';
import type {
  AutoBudgetConfig,
  Budget,
  MonthClose,
  Movement,
  RecurringMovement,
} from '../finance';
import type { FxCurrency } from '../fx';
import type { Goal } from '../goals';
import type { FinancialSnapshot } from '../hierarchy';
import type { LanguagePreference } from '../language';

export const BACKUP_APP_ID = 'cooper';
export const BACKUP_SCHEMA_VERSION = 1;

/**
 * App settings as stored in a backup. Structurally identical to the data
 * layer's `AppSettings` (core cannot import data, so the shape is restated
 * here; TypeScript's structural typing keeps both in lockstep at the seams).
 */
export interface BackupSettings {
  currency: CurrencyCode;
  themeMode: 'dark' | 'light' | 'system';
  language: LanguagePreference;
  /** Dashboard's informational second currency; null = off. Files that
   * predate it carry no key; parsing defaults them to null. */
  secondaryCurrency: FxCurrency | null;
}

/** Everything a backup carries. What the data layer collects and restores. */
export interface BackupPayload {
  movements: Movement[];
  recurring: RecurringMovement[];
  budgets: Budget[];
  /** Null when the user never changed a setting. */
  settings: BackupSettings | null;
  /** Null when the Escalera was never configured. */
  hierarchySnapshot: FinancialSnapshot | null;
  /** Empty when no month was ever closed. Files that predate the monthly
   * close carry no key at all; parsing defaults them to empty. */
  monthCloses: MonthClose[];
  /**
   * Null when the file predates the debts registry — restoring then clears
   * the on-device store so the scalar→list migration re-runs from the
   * restored snapshot. `[]` means a migrated, deliberately empty registry.
   * (An app predating the registry ignores this key on restore and keeps
   * only the snapshot's legacy scalars, which exports mirror for that
   * reason — see the data layer's collectBackup.)
   */
  debts: Debt[] | null;
  /**
   * Personal savings goals. Optional in the type because files (and stored
   * payload fixtures) that predate the feature carry no key at all; parsing
   * preserves that absence for losslessness. On restore, absent and null
   * alike CLEAR the on-device store — with no migration to re-seed (unlike
   * debts), keeping goals from a previous life would mix two datasets.
   * `[]` means a deliberately empty registry.
   */
  goals?: Goal[] | null;
  /**
   * Auto-budget filter (which expense categories Cooper budgets on its own,
   * remembered per month). Optional with the same policy as goals: files
   * that predate the feature carry no key, parsing preserves the absence,
   * and restoring absent/null alike leaves the store EMPTY so a filter from
   * a previous life never budgets the restored data.
   */
  autoBudgets?: AutoBudgetConfig[] | null;
}

/** The on-disk JSON document. */
export interface BackupFile extends BackupPayload {
  app: typeof BACKUP_APP_ID;
  schemaVersion: typeof BACKUP_SCHEMA_VERSION;
  /** ISO 8601 timestamp of when the export was created. */
  exportedAt: string;
}

/** Why a file could not be parsed as a COOPER backup. */
export type BackupParseError =
  | 'invalidJson'
  | 'notCooperBackup'
  | 'unsupportedVersion'
  | 'invalidShape';

export type ParseBackupResult =
  | { ok: true; backup: BackupFile }
  | { ok: false; reason: BackupParseError };

/** What the user reviews before confirming a restore. */
export interface BackupPreview {
  exportedAt: string;
  movementCount: number;
  recurringCount: number;
  budgetCount: number;
  /** Oldest movement date (ISO `YYYY-MM-DD`), or null when the log is empty. */
  firstDateISO: string | null;
  /** Newest movement date (ISO `YYYY-MM-DD`), or null when the log is empty. */
  lastDateISO: string | null;
  hasSettings: boolean;
  hasHierarchySnapshot: boolean;
}
