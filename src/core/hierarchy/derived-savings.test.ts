import { describe, expect, it } from 'vitest';

import type { Movement } from '../finance';
import { effectiveSavingsCents, ledgerSavingsCents } from './derived-savings';
import type { FinancialSnapshot } from './types';

let seq = 0;
function mv(
  partial: Pick<Movement, 'dateISO' | 'type' | 'categoryId' | 'amountCents'> & Partial<Movement>,
): Movement {
  seq += 1;
  return { id: `mv-${seq}`, concept: '', status: 'paid', ...partial };
}

function snapshot(partial: Partial<FinancialSnapshot> = {}): FinancialSnapshot {
  return {
    monthlyExpensesCents: 1_000_000,
    savingsCents: 500_000,
    expensiveDebtCents: 0,
    monthlySalaryCents: null,
    debtMonthlyPaymentCents: null,
    investsMonthly: false,
    updatedAt: '2026-06-01T10:00:00.000Z',
    ...partial,
  };
}

describe('ledgerSavingsCents', () => {
  it('sums liquid savings strictly after the anchor day', () => {
    const movements = [
      mv({ dateISO: '2026-06-01', type: 'saving', categoryId: 'ahorro', amountCents: 99_999 }),
      mv({ dateISO: '2026-06-02', type: 'saving', categoryId: 'ahorro', amountCents: 100_000 }),
      mv({ dateISO: '2026-06-20', type: 'saving', categoryId: 'ahorro', amountCents: 50_000 }),
    ];
    // The same-day movement is part of the typed baseline, so it is excluded.
    expect(ledgerSavingsCents(movements, '2026-06-01')).toBe(150_000);
  });

  it('subtracts withdrawals and ignores investment and non-saving types', () => {
    const movements = [
      mv({ dateISO: '2026-06-10', type: 'saving', categoryId: 'ahorro', amountCents: 100_000 }),
      mv({ dateISO: '2026-06-15', type: 'saving', categoryId: 'retiroAhorro', amountCents: 30_000 }),
      // Investment is level 4 — never feeds the liquid pool.
      mv({ dateISO: '2026-06-16', type: 'saving', categoryId: 'inversionAhorro', amountCents: 999_999 }),
      mv({ dateISO: '2026-06-17', type: 'income', categoryId: 'salario', amountCents: 999_999 }),
      mv({ dateISO: '2026-06-18', type: 'expense', categoryId: 'ocio', amountCents: 999_999 }),
    ];
    expect(ledgerSavingsCents(movements, '2026-06-01')).toBe(70_000);
  });
});

describe('effectiveSavingsCents', () => {
  it('adds the ledger delta to the snapshot baseline', () => {
    const movements = [
      mv({ dateISO: '2026-06-10', type: 'saving', categoryId: 'ahorro', amountCents: 100_000 }),
    ];
    expect(effectiveSavingsCents(snapshot(), movements)).toBe(600_000);
  });

  it('re-editing the form resets the anchor: earlier movements stop counting', () => {
    const movements = [
      mv({ dateISO: '2026-06-10', type: 'saving', categoryId: 'ahorro', amountCents: 100_000 }),
      mv({ dateISO: '2026-07-05', type: 'saving', categoryId: 'ahorro', amountCents: 20_000 }),
    ];
    const reedited = snapshot({ savingsCents: 600_000, updatedAt: '2026-07-01T08:00:00.000Z' });
    expect(effectiveSavingsCents(reedited, movements)).toBe(620_000);
  });

  it('anchors to savingsAnchorAt when present, not to updatedAt', () => {
    const movements = [
      mv({ dateISO: '2026-06-10', type: 'saving', categoryId: 'ahorro', amountCents: 100_000 }),
    ];
    // The form was re-saved in July (salary tweak), but the savings baseline
    // was last typed in June: the June movement must keep counting.
    const salaryTweaked = snapshot({
      updatedAt: '2026-07-01T08:00:00.000Z',
      savingsAnchorAt: '2026-06-01T10:00:00.000Z',
    });
    expect(effectiveSavingsCents(salaryTweaked, movements)).toBe(600_000);
  });

  it('falls back to updatedAt when the anchor is absent or null (old snapshots)', () => {
    const movements = [
      mv({ dateISO: '2026-06-10', type: 'saving', categoryId: 'ahorro', amountCents: 100_000 }),
    ];
    expect(effectiveSavingsCents(snapshot({ savingsAnchorAt: null }), movements)).toBe(600_000);
    const reedited = snapshot({ updatedAt: '2026-06-15T08:00:00.000Z' });
    expect(effectiveSavingsCents(reedited, movements)).toBe(500_000);
  });

  it('withdrawals can go below the baseline but never below zero', () => {
    const movements = [
      mv({ dateISO: '2026-06-10', type: 'saving', categoryId: 'retiroAhorro', amountCents: 200_000 }),
    ];
    expect(effectiveSavingsCents(snapshot(), movements)).toBe(300_000);

    const drained = [
      mv({ dateISO: '2026-06-10', type: 'saving', categoryId: 'retiroAhorro', amountCents: 900_000 }),
    ];
    expect(effectiveSavingsCents(snapshot(), drained)).toBe(0);
  });
});
