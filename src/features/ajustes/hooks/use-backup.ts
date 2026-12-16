/**
 * Backup actions for the Ajustes screen: export the full store as a versioned
 * JSON, export the movements log as CSV, and restore from a picked file.
 *
 * Restore is a two-step flow: picking a file only parses and previews it;
 * nothing is written until `confirmRestore`. After restoring, the settings
 * context is reloaded so theme/language/currency apply immediately.
 */

import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import {
  backupFileName,
  backupPreview,
  movementsCsvFileName,
  movementsToCsv,
  parseBackup,
  serializeBackup,
  type BackupFile,
  type BackupParseError,
  type BackupPreview,
} from '@/core/backup';
import { currencyFractionDigits } from '@/core/currency';
import {
  collectBackup,
  loadLastBackupAt,
  restoreBackup,
  saveLastBackupAt,
} from '@/data/backup-repository';
import { loadMovements } from '@/data/finance-repository';
import { useSettings } from '@/hooks/use-settings';
import { formatISODate, todayISO } from '@/utils/dates';

export type BackupBusy = 'exportJson' | 'exportCsv' | 'restore';

export type BackupError = BackupParseError | 'exportFailed' | 'restoreFailed';

export interface RestoreCandidate {
  backup: BackupFile;
  preview: BackupPreview;
}

/** Writes to the cache dir and opens the native share sheet. */
async function writeAndShare(name: string, content: string, uti: string): Promise<void> {
  const file = new File(Paths.cache, name);
  if (file.exists) {
    file.delete();
  }
  file.create();
  file.write(content);
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('sharing unavailable');
  }
  await Sharing.shareAsync(file.uri, { UTI: uti });
}

export function useBackup() {
  const { t, i18n } = useTranslation();
  const { settings, reload } = useSettings();
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [busy, setBusy] = useState<BackupBusy | null>(null);
  const [error, setError] = useState<BackupError | null>(null);
  const [candidate, setCandidate] = useState<RestoreCandidate | null>(null);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadLastBackupAt().then((at) => {
      if (!cancelled) {
        setLastBackupAt(at);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const exportBackup = useCallback(async () => {
    setBusy('exportJson');
    setError(null);
    setRestored(false);
    try {
      const now = new Date().toISOString();
      const backup = await collectBackup(now);
      await writeAndShare(backupFileName(todayISO()), serializeBackup(backup), 'public.json');
      await saveLastBackupAt(now);
      setLastBackupAt(now);
    } catch {
      setError('exportFailed');
    } finally {
      setBusy(null);
    }
  }, []);

  const exportCsv = useCallback(async () => {
    setBusy('exportCsv');
    setError(null);
    setRestored(false);
    try {
      const movements = await loadMovements();
      const language = i18n.language;
      const spanishConventions = language.startsWith('es');
      const csv = movementsToCsv(movements, {
        // Spanish Excel expects `;` + decimal comma; English `,` + point.
        delimiter: spanishConventions ? ';' : ',',
        decimalSeparator: spanishConventions ? ',' : '.',
        // Currency-aware: 0-decimal currencies (CLP/COP) export as whole units.
        fractionDigits: currencyFractionDigits(settings.currency),
        headers: [
          t('ajustes.data.csv.date'),
          t('ajustes.data.csv.type'),
          t('ajustes.data.csv.category'),
          t('ajustes.data.csv.concept'),
          t('ajustes.data.csv.amount'),
          t('ajustes.data.csv.status'),
        ],
        typeLabels: {
          income: t('registro.type.income'),
          expense: t('registro.type.expense'),
          saving: t('registro.type.saving'),
        },
        statusLabels: {
          paid: t('ajustes.data.csv.paid'),
          pending: t('ajustes.data.csv.pending'),
        },
        categoryLabel: (categoryId) => t(`finance.categories.${categoryId}`),
        formatDate: (dateISO) => formatISODate(dateISO),
      });
      await writeAndShare(
        movementsCsvFileName(todayISO()),
        csv,
        'public.comma-separated-values-text',
      );
    } catch {
      setError('exportFailed');
    } finally {
      setBusy(null);
    }
  }, [i18n.language, settings.currency, t]);

  const pickRestoreFile = useCallback(async () => {
    setError(null);
    setRestored(false);
    const result = await DocumentPicker.getDocumentAsync({
      type: 'application/json',
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled) {
      return;
    }
    setBusy('restore');
    try {
      const raw = await new File(result.assets[0].uri).text();
      const parsed = parseBackup(raw);
      if (!parsed.ok) {
        setError(parsed.reason);
        return;
      }
      setCandidate({ backup: parsed.backup, preview: backupPreview(parsed.backup) });
    } catch {
      setError('invalidJson');
    } finally {
      setBusy(null);
    }
  }, []);

  const confirmRestore = useCallback(async () => {
    if (candidate === null) {
      return;
    }
    setBusy('restore');
    setError(null);
    try {
      await restoreBackup(candidate.backup);
      await reload();
      setCandidate(null);
      setRestored(true);
    } catch {
      setError('restoreFailed');
    } finally {
      setBusy(null);
    }
  }, [candidate, reload]);

  const cancelRestore = useCallback(() => {
    setCandidate(null);
    setError(null);
  }, []);

  return {
    lastBackupAt,
    busy,
    error,
    restored,
    candidate,
    exportBackup,
    exportCsv,
    pickRestoreFile,
    confirmRestore,
    cancelRestore,
  };
}
