import { describe, expect, it } from 'vitest';

import { periodRange, summarizeRange } from './period';
import type { Movement } from './types';

let seq = 0;
function mv(
  partial: Pick<Movement, 'dateISO' | 'type' | 'categoryId' | 'amountCents'> & Partial<Movement>,
): Movement {
  seq += 1;
  return { id: `mv-${seq}`, concept: '', status: 'paid', ...partial };
}

describe('periodRange', () => {
  it('day: the date itself', () => {
    expect(periodRange('2026-07-10', 'day')).toEqual({
      startISO: '2026-07-10',
      endISO: '2026-07-10',
    });
  });

  it('week: Monday–Sunday around a midweek date, crossing the month boundary', () => {
    // 2026-07-01 is a Wednesday; its week starts in June.
    expect(periodRange('2026-07-01', 'week')).toEqual({
      startISO: '2026-06-29',
      endISO: '2026-07-05',
    });
  });

  it('week: a Sunday belongs to the week begun the previous Monday', () => {
    expect(periodRange('2026-07-05', 'week')).toEqual({
      startISO: '2026-06-29',
      endISO: '2026-07-05',
    });
  });

  it('week: a Monday starts its own week', () => {
    expect(periodRange('2026-06-29', 'week')).toEqual({
      startISO: '2026-06-29',
      endISO: '2026-07-05',
    });
  });

  it('week: crosses the year boundary', () => {
    // 2026-01-01 is a Thursday; its week starts in 2025.
    expect(periodRange('2026-01-01', 'week')).toEqual({
      startISO: '2025-12-29',
      endISO: '2026-01-04',
    });
  });

  it('month: first to last day, February and leap years included', () => {
    expect(periodRange('2026-07-10', 'month')).toEqual({
      startISO: '2026-07-01',
      endISO: '2026-07-31',
    });
    expect(periodRange('2026-02-15', 'month')).toEqual({
      startISO: '2026-02-01',
      endISO: '2026-02-28',
    });
    expect(periodRange('2028-02-15', 'month')).toEqual({
      startISO: '2028-02-01',
      endISO: '2028-02-29',
    });
  });
});

describe('summarizeRange', () => {
  const movements = [
    mv({ dateISO: '2026-06-29', type: 'income', categoryId: 'salario', amountCents: 10000 }),
    mv({
      dateISO: '2026-07-02',
      type: 'expense',
      categoryId: 'alimentacion',
      amountCents: 3000,
      status: 'pending',
    }),
    mv({ dateISO: '2026-07-05', type: 'expense', categoryId: 'ocio', amountCents: 5000 }),
    mv({ dateISO: '2026-07-05', type: 'saving', categoryId: 'ahorro', amountCents: 1000 }),
    // Just outside the range on both sides.
    mv({ dateISO: '2026-06-28', type: 'expense', categoryId: 'ocio', amountCents: 77777 }),
    mv({ dateISO: '2026-07-06', type: 'expense', categoryId: 'ocio', amountCents: 88888 }),
  ];
  const week = { startISO: '2026-06-29', endISO: '2026-07-05' };

  it('is inclusive on both ends and ignores movements outside the range', () => {
    const summary = summarizeRange(movements, week);
    expect(summary.movementCount).toBe(4);
    expect(summary.incomeCents).toBe(10000);
    expect(summary.expenseCents).toBe(8000);
    expect(summary.savingsCents).toBe(1000);
    expect(summary.remainingCents).toBe(1000);
  });

  it('counts pending movements like the monthly summary does', () => {
    const summary = summarizeRange(movements, week);
    expect(summary.expenseCents).toBe(8000); // 3000 of it still pending
  });

  it('breaks down expenses by category, active only, sorted by spend', () => {
    const summary = summarizeRange(movements, week);
    expect(summary.expenses.map((s) => ({ id: s.categoryId, cents: s.actualCents }))).toEqual([
      { id: 'ocio', cents: 5000 },
      { id: 'alimentacion', cents: 3000 },
    ]);
    // Sub-month granularity never carries budget data.
    expect(summary.expenses.every((s) => s.budgetCents === null)).toBe(true);
  });

  it('returns zeros on an empty range', () => {
    const summary = summarizeRange(movements, { startISO: '2027-01-01', endISO: '2027-01-31' });
    expect(summary.movementCount).toBe(0);
    expect(summary.remainingCents).toBe(0);
    expect(summary.expenses).toEqual([]);
  });
});

describe('summarizeRange — saving withdrawals', () => {
  it('nets withdrawals out of the period savings total', () => {
    const movements = [
      mv({ dateISO: '2026-07-10', type: 'saving', categoryId: 'ahorro', amountCents: 50000 }),
      mv({ dateISO: '2026-07-10', type: 'saving', categoryId: 'retiroAhorro', amountCents: 20000 }),
    ];
    const summary = summarizeRange(movements, { startISO: '2026-07-10', endISO: '2026-07-10' });
    expect(summary.savingsCents).toBe(30000);
    expect(summary.remainingCents).toBe(-30000);
  });
});
