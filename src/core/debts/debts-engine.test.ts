import { describe, expect, it } from 'vitest';

import {
  activeDebts,
  debtProgress,
  expensiveDebtFreeMonthKey,
  expensiveDebtProgress,
  expensiveOutstandingCents,
  legacyDebtScalars,
  monthsSinceUpdate,
  paidSinceUpdateCents,
  sortDebts,
} from './debts-engine';
import type { Debt } from './types';
import type { Movement } from '../finance';

let seq = 0;
function debt(partial: Partial<Debt> = {}): Debt {
  seq += 1;
  return {
    id: `db-${seq}`,
    name: `Deuda ${seq}`,
    outstandingCents: 100_000,
    originalCents: null,
    monthlyPaymentCents: null,
    dueMonthKey: null,
    expensive: true,
    settled: false,
    updatedAt: '2026-07-11T10:00:00.000Z',
    ...partial,
  };
}

describe('expensiveOutstandingCents', () => {
  it('sums only active expensive debts', () => {
    const debts = [
      debt({ outstandingCents: 50_000 }),
      // The car loan: visible, but never gates level 2.
      debt({ outstandingCents: 592_000, expensive: false }),
      debt({ outstandingCents: 30_000, settled: true }),
      debt({ outstandingCents: -5, expensive: true }),
    ];
    expect(expensiveOutstandingCents(debts)).toBe(50_000);
    expect(expensiveOutstandingCents([])).toBe(0);
  });
});

describe('debtProgress', () => {
  it('is the paid ratio when the original total is known', () => {
    expect(debtProgress(debt({ outstandingCents: 40_000, originalCents: 100_000 }))).toBe(0.6);
  });

  it('is null without an original, 1 when settled, clamped under interest', () => {
    expect(debtProgress(debt({ originalCents: null }))).toBeNull();
    expect(debtProgress(debt({ settled: true, originalCents: null }))).toBe(1);
    // Interest pushed outstanding above the original: never a negative ratio.
    expect(debtProgress(debt({ outstandingCents: 120_000, originalCents: 100_000 }))).toBe(0);
  });
});

describe('expensiveDebtProgress', () => {
  it('aggregates paid/original across expensive debts, settled counted as paid', () => {
    const debts = [
      debt({ outstandingCents: 40_000, originalCents: 100_000 }),
      debt({ settled: true, outstandingCents: 0, originalCents: 100_000 }),
      // Cheap debt without original must not break the expensive ratio.
      debt({ expensive: false, originalCents: null }),
    ];
    // paid = 60_000 + 100_000 over 200_000.
    expect(expensiveDebtProgress(debts)).toBe(0.8);
  });

  it('is null with no expensive debts or when an ACTIVE one lacks an original', () => {
    expect(expensiveDebtProgress([])).toBeNull();
    expect(expensiveDebtProgress([debt({ expensive: false })])).toBeNull();
    const partial = [
      debt({ outstandingCents: 40_000, originalCents: 100_000 }),
      debt({ originalCents: null }),
    ];
    // A partial ratio would be an invented number on the ring.
    expect(expensiveDebtProgress(partial)).toBeNull();
  });

  it('skips settled debts without an original instead of freezing the aggregate', () => {
    // The migrated debt (original unknown) gets paid off and settled: the
    // remaining measurable debt must recover its honest ratio.
    const debts = [
      debt({ settled: true, outstandingCents: 0, originalCents: null }),
      debt({ outstandingCents: 40_000, originalCents: 100_000 }),
    ];
    expect(expensiveDebtProgress(debts)).toBe(0.6);
    // Alone it still has nothing measurable to say.
    expect(
      expensiveDebtProgress([debt({ settled: true, outstandingCents: 0, originalCents: null })]),
    ).toBeNull();
  });
});

describe('expensiveDebtFreeMonthKey', () => {
  it('is the LATEST individual payoff, never sum/sum', () => {
    const debts = [
      // 100k at 50k/month → 2 payments → free in 2026-08.
      debt({ outstandingCents: 100_000, monthlyPaymentCents: 50_000 }),
      // 60k at 10k/month → 6 payments → free in 2026-12.
      debt({ outstandingCents: 60_000, monthlyPaymentCents: 10_000 }),
    ];
    // sum/sum would say ceil(160k/60k) = 3 payments → 2026-09: a lie.
    expect(expensiveDebtFreeMonthKey(debts, '2026-07')).toBe('2026-12');
  });

  it('is null when any active expensive debt has no payment, or none exist', () => {
    const debts = [
      debt({ outstandingCents: 100_000, monthlyPaymentCents: 50_000 }),
      debt({ outstandingCents: 60_000, monthlyPaymentCents: null }),
    ];
    expect(expensiveDebtFreeMonthKey(debts, '2026-07')).toBeNull();
    expect(expensiveDebtFreeMonthKey([], '2026-07')).toBeNull();
    expect(
      expensiveDebtFreeMonthKey([debt({ expensive: false, monthlyPaymentCents: 1 })], '2026-07'),
    ).toBeNull();
  });
});

describe('monthsSinceUpdate', () => {
  it('counts whole calendar months, across years, never negative', () => {
    const d = debt({ updatedAt: '2026-05-20T10:00:00.000Z' });
    expect(monthsSinceUpdate(d, '2026-07-11')).toBe(2);
    expect(monthsSinceUpdate(d, '2027-01-01')).toBe(8);
    expect(monthsSinceUpdate(d, '2026-05-31')).toBe(0);
    expect(monthsSinceUpdate(d, '2026-04-01')).toBe(0);
  });
});

describe('legacyDebtScalars', () => {
  it('mirrors payment only when EVERY active expensive debt declares one', () => {
    const complete = [
      debt({ outstandingCents: 40_000, monthlyPaymentCents: 21_000 }),
      debt({ outstandingCents: 10_000, monthlyPaymentCents: 9_000 }),
      debt({ expensive: false, outstandingCents: 592_000, monthlyPaymentCents: 21_000 }),
      debt({ settled: true, outstandingCents: 0, monthlyPaymentCents: 5_000 }),
    ];
    expect(legacyDebtScalars(complete)).toEqual({
      expensiveDebtCents: 50_000,
      debtMonthlyPaymentCents: 30_000,
    });

    // A partial Σ would make the old app project a payoff date the new
    // engine refuses to show.
    const partial = [
      debt({ outstandingCents: 40_000, monthlyPaymentCents: 21_000 }),
      debt({ outstandingCents: 10_000, monthlyPaymentCents: null }),
    ];
    expect(legacyDebtScalars(partial)).toEqual({
      expensiveDebtCents: 50_000,
      debtMonthlyPaymentCents: null,
    });
    expect(legacyDebtScalars([debt({ monthlyPaymentCents: null })]).debtMonthlyPaymentCents).toBeNull();
  });
});

describe('sortDebts / activeDebts', () => {
  it('orders active expensive, active cheap, settled last', () => {
    const settled = debt({ settled: true });
    const cheap = debt({ expensive: false });
    const hot = debt();
    expect(sortDebts([settled, cheap, hot]).map((d) => d.id)).toEqual([hot.id, cheap.id, settled.id]);
    expect(activeDebts([settled, cheap, hot])).toHaveLength(2);
  });
});

describe('paidSinceUpdateCents', () => {
  let mvSeq = 0;
  function payment(
    partial: Pick<Movement, 'dateISO' | 'amountCents'> & Partial<Movement>,
  ): Movement {
    mvSeq += 1;
    return {
      id: `mv-${mvSeq}`,
      type: 'expense',
      categoryId: 'deuda',
      concept: 'Cuota',
      status: 'paid',
      ...partial,
    };
  }

  // Outstanding typed on 2026-07-01; payments land after.
  const loan = debt({ id: 'db-loan', updatedAt: '2026-07-01T09:00:00.000Z' });

  it('sums only PAID expenses linked to this debt after the update day', () => {
    const movements = [
      payment({ dateISO: '2026-07-05', amountCents: 30_000, debtId: 'db-loan' }),
      payment({ dateISO: '2026-08-05', amountCents: 30_000, debtId: 'db-loan' }),
      // Another debt's payment never leaks in.
      payment({ dateISO: '2026-07-05', amountCents: 99_999, debtId: 'db-other' }),
      // Unlinked debt-category expense: no link, no count.
      payment({ dateISO: '2026-07-05', amountCents: 11_111 }),
    ];
    expect(paidSinceUpdateCents(loan, movements)).toBe(60_000);
  });

  it('ignores pending quotas — the label says PAID', () => {
    const movements = [
      payment({ dateISO: '2026-07-05', amountCents: 30_000, debtId: 'db-loan', status: 'pending' }),
    ];
    expect(paidSinceUpdateCents(loan, movements)).toBe(0);
  });

  it('ignores payments on or before the update day (already reflected)', () => {
    const movements = [
      payment({ dateISO: '2026-07-01', amountCents: 30_000, debtId: 'db-loan' }),
      payment({ dateISO: '2026-06-05', amountCents: 30_000, debtId: 'db-loan' }),
    ];
    expect(paidSinceUpdateCents(loan, movements)).toBe(0);
  });

  it('ignores non-expense movements and clamps negative amounts', () => {
    const movements = [
      payment({ dateISO: '2026-07-05', amountCents: 30_000, debtId: 'db-loan', type: 'saving' }),
      payment({ dateISO: '2026-07-06', amountCents: -500, debtId: 'db-loan' }),
    ];
    expect(paidSinceUpdateCents(loan, movements)).toBe(0);
  });
});
