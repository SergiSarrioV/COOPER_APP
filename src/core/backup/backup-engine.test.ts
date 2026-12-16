import { describe, expect, it } from 'vitest';

import {
  backupFileName,
  backupPreview,
  createBackupFile,
  parseBackup,
  serializeBackup,
} from './backup-engine';
import type { BackupPayload } from './types';

const payload: BackupPayload = {
  movements: [
    {
      id: 'mv-1',
      dateISO: '2026-06-01',
      type: 'income',
      categoryId: 'salario',
      concept: 'Nómina junio',
      amountCents: 3400000,
      status: 'paid',
      recurringId: 'rc-1',
    },
    {
      id: 'mv-2',
      dateISO: '2026-07-03',
      type: 'expense',
      categoryId: 'alimentacion',
      concept: 'Compra semanal',
      amountCents: 12345,
      status: 'pending',
    },
  ],
  recurring: [
    {
      id: 'rc-1',
      type: 'income',
      categoryId: 'salario',
      concept: 'Nómina',
      amountCents: 3400000,
      startISO: '2026-01-01',
      endMonthKey: null,
      materializedThrough: '2026-07',
    },
  ],
  budgets: [{ monthKey: '2026-07', categoryId: 'alimentacion', amountCents: 40000 }],
  settings: { currency: 'NOK', themeMode: 'dark', language: 'es', secondaryCurrency: 'EUR' },
  hierarchySnapshot: {
    monthlyExpensesCents: 680000,
    savingsCents: 100000,
    expensiveDebtCents: 0,
    monthlySalaryCents: 3400000,
    debtMonthlyPaymentCents: null,
    investsMonthly: false,
    updatedAt: '2026-07-10T10:00:00.000Z',
    savingsAnchorAt: '2026-07-01T10:00:00.000Z',
  },
  debts: [
    {
      id: 'db-1',
      name: 'Tarjeta',
      outstandingCents: 40000,
      originalCents: 100000,
      monthlyPaymentCents: 21000,
      dueMonthKey: '2030-06',
      expensive: true,
      settled: false,
      updatedAt: '2026-07-10T10:00:00.000Z',
    },
  ],
  monthCloses: [
    {
      monthKey: '2026-06',
      closedAt: '2026-07-01T09:00:00.000Z',
      savedCents: 500000,
      movementId: 'mv-close-1',
    },
  ],
};

const file = createBackupFile(payload, '2026-07-10T12:00:00.000Z');

describe('round trip', () => {
  it('create → serialize → parse is lossless', () => {
    const parsed = parseBackup(serializeBackup(file));
    expect(parsed).toEqual({ ok: true, backup: file });
  });

  it('names the file after the export day', () => {
    expect(backupFileName('2026-07-10')).toBe('cooper-backup-2026-07-10.json');
  });
});

describe('backupPreview', () => {
  it('summarizes counts, movement date range and optional stores', () => {
    expect(backupPreview(file)).toEqual({
      exportedAt: '2026-07-10T12:00:00.000Z',
      movementCount: 2,
      recurringCount: 1,
      budgetCount: 1,
      firstDateISO: '2026-06-01',
      lastDateISO: '2026-07-03',
      hasSettings: true,
      hasHierarchySnapshot: true,
    });
  });

  it('has no date range on an empty log', () => {
    const empty = createBackupFile(
      { ...payload, movements: [], settings: null, hierarchySnapshot: null },
      '2026-07-10T12:00:00.000Z',
    );
    expect(backupPreview(empty)).toMatchObject({
      movementCount: 0,
      firstDateISO: null,
      lastDateISO: null,
      hasSettings: false,
      hasHierarchySnapshot: false,
    });
  });
});

describe('parseBackup hardening', () => {
  function tamper(mutate: (doc: any) => void): ReturnType<typeof parseBackup> {
    const doc = JSON.parse(serializeBackup(file));
    mutate(doc);
    return parseBackup(JSON.stringify(doc));
  }

  it('strips stray keys from hand-edited files instead of letting them leak', () => {
    const parsed = tamper((doc) => {
      doc.movements[0].evil = 'x';
      doc.extra = true;
    });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect('evil' in parsed.backup.movements[0]).toBe(false);
      expect('extra' in parsed.backup).toBe(false);
    }
  });

  it('defaults pre-status movements to paid, like the repository does', () => {
    const parsed = tamper((doc) => {
      delete doc.movements[0].status;
    });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.backup.movements[0].status).toBe('paid');
    }
  });

  it('accepts an absent settings/hierarchy but rejects malformed ones', () => {
    expect(tamper((doc) => (doc.settings = null)).ok).toBe(true);
    expect(tamper((doc) => (doc.settings = { currency: 'JPY' }))).toEqual({
      ok: false,
      reason: 'invalidShape',
    });
    expect(tamper((doc) => (doc.hierarchySnapshot = { savingsCents: 'mucho' }))).toEqual({
      ok: false,
      reason: 'invalidShape',
    });
  });

  it('defaults a pre-Sprint-10 settings block to no secondary currency, rejecting junk', () => {
    const preSecondary = tamper((doc) => {
      delete doc.settings.secondaryCurrency;
    });
    expect(preSecondary.ok).toBe(true);
    if (preSecondary.ok) {
      expect(preSecondary.backup.settings?.secondaryCurrency).toBeNull();
    }
    expect(tamper((doc) => (doc.settings.secondaryCurrency = 'BITCOIN'))).toEqual({
      ok: false,
      reason: 'invalidShape',
    });
  });

  it('defaults a pre-registry file to no debts store, rejecting junk', () => {
    // Absent key and explicit null both mean "never migrated": restore must
    // leave the on-device store absent so the scalar seeding re-runs.
    for (const wipe of [
      (doc: Record<string, unknown>) => delete doc.debts,
      (doc: Record<string, unknown>) => (doc.debts = null),
    ]) {
      const preRegistry = tamper((doc) => void wipe(doc));
      expect(preRegistry.ok).toBe(true);
      if (preRegistry.ok) {
        expect(preRegistry.backup.debts).toBeNull();
      }
    }
    expect(tamper((doc) => (doc.debts = 'muchas'))).toEqual({
      ok: false,
      reason: 'invalidShape',
    });
    expect(tamper((doc) => (doc.debts = [{ id: 'db-2', name: 'rota' }]))).toEqual({
      ok: false,
      reason: 'invalidShape',
    });
  });

  it('round-trips a populated goals store losslessly', () => {
    const withGoals = createBackupFile(
      {
        ...payload,
        goals: [
          {
            id: 'gl-1',
            name: 'Viaje a Japón',
            targetCents: 300000,
            assignedCents: 120000,
            dueMonthKey: '2027-06',
            achieved: false,
            updatedAt: '2026-07-12T10:00:00.000Z',
          },
        ],
      },
      '2026-07-12T12:00:00.000Z',
    );
    expect(parseBackup(serializeBackup(withGoals))).toEqual({ ok: true, backup: withGoals });
  });

  it('preserves a pre-goals file (absent stays absent, null stays null), rejecting junk', () => {
    // No legacy migration for goals: unlike debts (absent → null), an absent
    // key round-trips as absent (losslessness) and null stays null. Restore
    // clears the store for both, so a previous life never mixes in.
    const preGoals = tamper((doc) => delete doc.goals);
    expect(preGoals.ok).toBe(true);
    if (preGoals.ok) {
      expect('goals' in preGoals.backup).toBe(false);
    }
    const nulled = tamper((doc) => (doc.goals = null));
    expect(nulled.ok).toBe(true);
    if (nulled.ok) {
      expect(nulled.backup.goals).toBeNull();
    }
    // A non-array, or an array with one invalid entry, rejects the whole file.
    expect(tamper((doc) => (doc.goals = 'muchas'))).toEqual({ ok: false, reason: 'invalidShape' });
    expect(tamper((doc) => (doc.goals = [{ id: 'gl-2', name: 'rota' }]))).toEqual({
      ok: false,
      reason: 'invalidShape',
    });
  });

  it('round-trips debt-linked movements and templates, rejecting junk links', () => {
    const linked = createBackupFile(
      {
        ...payload,
        movements: [
          ...payload.movements,
          {
            id: 'mv-9',
            dateISO: '2026-07-05',
            type: 'expense',
            categoryId: 'deuda',
            concept: 'Cuota préstamo',
            amountCents: 30000,
            status: 'paid',
            debtId: 'db-1',
          },
        ],
        recurring: [...payload.recurring, { ...payload.recurring[0], id: 'rc-9', debtId: 'db-1' }],
      },
      '2026-07-13T12:00:00.000Z',
    );
    expect(parseBackup(serializeBackup(linked))).toEqual({ ok: true, backup: linked });
    // An empty link is junk, not an absent key: the file rejects.
    expect(tamper((doc) => (doc.movements[0].debtId = ''))).toEqual({
      ok: false,
      reason: 'invalidShape',
    });
  });

  it('round-trips the auto-budget filter losslessly', () => {
    const withAutoBudgets = createBackupFile(
      {
        ...payload,
        autoBudgets: [
          { monthKey: '2026-06', categoryIds: ['ocio', 'salud'] },
          { monthKey: '2026-07', categoryIds: ['alimentacion', 'transporte', 'ocio'] },
        ],
      },
      '2026-07-13T12:00:00.000Z',
    );
    expect(parseBackup(serializeBackup(withAutoBudgets))).toEqual({
      ok: true,
      backup: withAutoBudgets,
    });
  });

  it('preserves a pre-auto-budget file (absent stays absent, null stays null), rejecting junk', () => {
    // Same policy as goals: absence round-trips, restore clears the store.
    const preAuto = tamper((doc) => delete doc.autoBudgets);
    expect(preAuto.ok).toBe(true);
    if (preAuto.ok) {
      expect('autoBudgets' in preAuto.backup).toBe(false);
    }
    const nulled = tamper((doc) => (doc.autoBudgets = null));
    expect(nulled.ok).toBe(true);
    if (nulled.ok) {
      expect(nulled.backup.autoBudgets).toBeNull();
    }
    expect(tamper((doc) => (doc.autoBudgets = 'todo'))).toEqual({
      ok: false,
      reason: 'invalidShape',
    });
    // Only known EXPENSE categories may be in a filter.
    expect(
      tamper((doc) => (doc.autoBudgets = [{ monthKey: '2026-07', categoryIds: ['salario'] }])),
    ).toEqual({ ok: false, reason: 'invalidShape' });
  });

  it('defaults a pre-anchor snapshot to no savings anchor, rejecting junk', () => {
    const preAnchor = tamper((doc) => {
      delete doc.hierarchySnapshot.savingsAnchorAt;
    });
    expect(preAnchor.ok).toBe(true);
    if (preAnchor.ok) {
      expect(preAnchor.backup.hierarchySnapshot?.savingsAnchorAt).toBeNull();
    }
    expect(tamper((doc) => (doc.hierarchySnapshot.savingsAnchorAt = 'ayer'))).toEqual({
      ok: false,
      reason: 'invalidShape',
    });
  });

  it('accepts null essential expenses (auto mode) but rejects junk', () => {
    const auto = tamper((doc) => {
      doc.hierarchySnapshot.monthlyExpensesCents = null;
    });
    expect(auto.ok).toBe(true);
    if (auto.ok) {
      expect(auto.backup.hierarchySnapshot?.monthlyExpensesCents).toBeNull();
    }
    expect(tamper((doc) => (doc.hierarchySnapshot.monthlyExpensesCents = 'poco'))).toEqual({
      ok: false,
      reason: 'invalidShape',
    });
  });

  it('accepts a null invests switch (auto mode) but rejects junk', () => {
    const auto = tamper((doc) => {
      doc.hierarchySnapshot.investsMonthly = null;
    });
    expect(auto.ok).toBe(true);
    if (auto.ok) {
      expect(auto.backup.hierarchySnapshot?.investsMonthly).toBeNull();
    }
    expect(tamper((doc) => (doc.hierarchySnapshot.investsMonthly = 'a veces'))).toEqual({
      ok: false,
      reason: 'invalidShape',
    });
  });

  it('defaults pre-close files to no closes, but rejects malformed close entries', () => {
    const preClose = tamper((doc) => {
      delete doc.monthCloses;
    });
    expect(preClose.ok).toBe(true);
    if (preClose.ok) {
      expect(preClose.backup.monthCloses).toEqual([]);
    }
    expect(tamper((doc) => (doc.monthCloses = [{ monthKey: 'nope' }]))).toEqual({
      ok: false,
      reason: 'invalidShape',
    });
  });

  it('rejects broken JSON, foreign files and future schema versions with typed reasons', () => {
    expect(parseBackup('{nope')).toEqual({ ok: false, reason: 'invalidJson' });
    expect(parseBackup('"just a string"')).toEqual({ ok: false, reason: 'notCooperBackup' });
    expect(parseBackup(JSON.stringify({ app: 'other' }))).toEqual({
      ok: false,
      reason: 'notCooperBackup',
    });
    expect(tamper((doc) => (doc.schemaVersion = 99))).toEqual({
      ok: false,
      reason: 'unsupportedVersion',
    });
  });

  it('rejects the whole file when a single entry is corrupt — a lossy restore is data loss', () => {
    expect(tamper((doc) => (doc.movements[1].amountCents = 12.5))).toEqual({
      ok: false,
      reason: 'invalidShape',
    });
    expect(tamper((doc) => (doc.budgets[0].monthKey = 'nope'))).toEqual({
      ok: false,
      reason: 'invalidShape',
    });
    expect(tamper((doc) => (doc.recurring[0].materializedThrough = 42))).toEqual({
      ok: false,
      reason: 'invalidShape',
    });
    // Unknown category for the type: would crash the category catalogs downstream.
    expect(tamper((doc) => (doc.movements[0].categoryId = 'vivienda'))).toEqual({
      ok: false,
      reason: 'invalidShape',
    });
  });
});
