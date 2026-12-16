/**
 * Backup collection and restore. Composes the other repositories: collecting
 * reads through their validated loaders, restoring writes every store back.
 *
 * Restore is not transactional (kv-store has no multi-key transaction), so
 * the order goes finance data → hierarchy → settings: a failure midway leaves
 * at worst restored data with the previous settings, never a mixed log.
 */

import Storage from 'expo-sqlite/kv-store';

import { createBackupFile, type BackupFile, type BackupPayload } from '@/core/backup';
import { legacyDebtScalars } from '@/core/debts';

import { clearDebtsStore, loadDebts, saveDebts } from './debts-repository';
import {
  loadAutoBudgetConfigs,
  loadBudgets,
  loadMonthCloses,
  loadMovements,
  loadRecurring,
  replaceFinanceStore,
} from './finance-repository';
import { clearGoalsStore, loadGoals, saveGoals } from './goals-repository';
import {
  clearFinancialSnapshot,
  loadFinancialSnapshot,
  saveFinancialSnapshot,
} from './hierarchy-repository';
import { loadSettings, saveSettings } from './settings-repository';

const LAST_BACKUP_AT_KEY = 'cooper.backup.lastExportAt.v1';

/** Snapshots every store into a versioned backup file. */
export async function collectBackup(exportedAtISO: string): Promise<BackupFile> {
  const [
    movements,
    recurring,
    budgets,
    settings,
    hierarchySnapshot,
    monthCloses,
    debts,
    goals,
    autoBudgets,
  ] = await Promise.all([
    loadMovements(),
    loadRecurring(),
    loadBudgets(),
    loadSettings(),
    loadFinancialSnapshot(),
    loadMonthCloses(),
    loadDebts(),
    loadGoals(),
    loadAutoBudgetConfigs(),
  ]);
  const payload: BackupPayload = {
    movements,
    recurring,
    budgets,
    settings,
    // Apps that predate the registry ignore the `debts` key on restore, so
    // exports mirror its sums into the snapshot's legacy scalars — the level
    // 2 they reconstruct stays truthful. On-device data is never rewritten.
    hierarchySnapshot:
      debts != null && hierarchySnapshot != null
        ? { ...hierarchySnapshot, ...legacyDebtScalars(debts) }
        : hierarchySnapshot,
    monthCloses,
    debts,
    goals,
    autoBudgets,
  };
  return createBackupFile(payload, exportedAtISO);
}

/** Replaces every store with the backup's contents. */
export async function restoreBackup(backup: BackupFile): Promise<void> {
  await replaceFinanceStore({
    movements: backup.movements,
    recurring: backup.recurring,
    budgets: backup.budgets,
    monthCloses: backup.monthCloses,
    // Pre-feature file (absent or null): an empty filter — configs from a
    // previous life must never budget the restored data.
    autoBudgets: backup.autoBudgets ?? [],
  });
  if (backup.hierarchySnapshot != null) {
    await saveFinancialSnapshot(backup.hierarchySnapshot);
  } else {
    await clearFinancialSnapshot();
  }
  if (backup.debts != null) {
    await saveDebts(backup.debts);
  } else {
    // Pre-registry file: leave the store unmigrated so the scalar→list
    // seeding re-runs from the snapshot restored above.
    await clearDebtsStore();
  }
  if (backup.goals != null) {
    await saveGoals(backup.goals);
  } else {
    // Pre-goals file (key absent or null): with no migration to re-seed,
    // clearing is the only way to keep goals from a previous life from
    // mixing into the restored data.
    await clearGoalsStore();
  }
  if (backup.settings != null) {
    // Device-local state is not financial data and doesn't travel in backups:
    // restoring must never silently disable an active lock on this device,
    // replay the first-run intro, drop the close-reminder schedule, reshuffle
    // which savings card leads the Dashboard pager, nor wipe the Panel layout.
    const { biometricLock, onboardingDone, closeReminder, savingsCardPin, dashboardLayout } =
      await loadSettings();
    await saveSettings({
      ...backup.settings,
      biometricLock,
      onboardingDone,
      closeReminder,
      savingsCardPin,
      dashboardLayout,
    });
  }
}

/** ISO timestamp of the last export, or null when none was ever made. */
export async function loadLastBackupAt(): Promise<string | null> {
  try {
    const raw = await Storage.getItem(LAST_BACKUP_AT_KEY);
    return raw != null && !Number.isNaN(Date.parse(raw)) ? raw : null;
  } catch {
    return null;
  }
}

export async function saveLastBackupAt(timestampISO: string): Promise<void> {
  await Storage.setItem(LAST_BACKUP_AT_KEY, timestampISO);
}

/** Forgets the last-export timestamp — a full data reset makes it obsolete
 * (that backup snapshotted data that no longer exists on this device). */
export async function clearLastBackupAt(): Promise<void> {
  await Storage.removeItem(LAST_BACKUP_AT_KEY);
}
