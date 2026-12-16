import { describe, expect, it } from 'vitest';

import { accumulatedBalanceCents, accumulatedSeries } from './accumulated';
import type { Movement } from './types';

let seq = 0;
function mv(
  partial: Pick<Movement, 'dateISO' | 'type' | 'categoryId' | 'amountCents'> & Partial<Movement>,
): Movement {
  seq += 1;
  return { id: `mv-${seq}`, concept: '', status: 'paid', ...partial };
}

// The scenario from the product question: a base saved as income in May, a
// salary and spend in June, then the current month in July.
const scenario: Movement[] = [
  mv({ dateISO: '2026-05-15', type: 'income', categoryId: 'otrosIngresos', amountCents: 2_000_000 }),
  mv({ dateISO: '2026-06-25', type: 'income', categoryId: 'salario', amountCents: 2_894_525 }),
  mv({ dateISO: '2026-06-10', type: 'expense', categoryId: 'alimentacion', amountCents: 500_000 }),
  mv({ dateISO: '2026-06-18', type: 'expense', categoryId: 'ocio', amountCents: 300_000 }),
  mv({ dateISO: '2026-07-05', type: 'income', categoryId: 'salario', amountCents: 2_894_525 }),
  mv({ dateISO: '2026-07-08', type: 'expense', categoryId: 'alimentacion', amountCents: 400_000 }),
];

describe('accumulatedBalanceCents', () => {
  it('is zero on an empty log', () => {
    expect(accumulatedBalanceCents([], '2026-07')).toBe(0);
  });

  it('chains every month up to and including the reference month', () => {
    // May: +2_000_000. June: +2_894_525 − 800_000. July: +2_894_525 − 400_000.
    expect(accumulatedBalanceCents(scenario, '2026-05')).toBe(2_000_000);
    expect(accumulatedBalanceCents(scenario, '2026-06')).toBe(2_000_000 + 2_894_525 - 800_000);
    expect(accumulatedBalanceCents(scenario, '2026-07')).toBe(
      2_000_000 + (2_894_525 - 800_000) + (2_894_525 - 400_000),
    );
  });

  it('ignores movements dated after the reference month', () => {
    // Standing at June must not see July's salary or spend.
    expect(accumulatedBalanceCents(scenario, '2026-06')).toBe(2_000_000 + 2_894_525 - 800_000);
  });

  it('treats savings as internal transfers: they never change the balance', () => {
    const movements = [
      mv({ dateISO: '2026-07-01', type: 'income', categoryId: 'salario', amountCents: 300_000 }),
      mv({ dateISO: '2026-07-10', type: 'saving', categoryId: 'ahorro', amountCents: 120_000 }),
      mv({ dateISO: '2026-07-20', type: 'saving', categoryId: 'retiroAhorro', amountCents: 50_000 }),
      mv({ dateISO: '2026-07-25', type: 'saving', categoryId: 'inversionAhorro', amountCents: 80_000 }),
    ];
    // Only the income counts; moving money in/out of savings is a no-op.
    expect(accumulatedBalanceCents(movements, '2026-07')).toBe(300_000);
  });

  it('adds an opening balance for money that predates the first movement', () => {
    const movements = [
      mv({ dateISO: '2026-07-02', type: 'expense', categoryId: 'ocio', amountCents: 10_000 }),
    ];
    expect(accumulatedBalanceCents(movements, '2026-07', 1_000_000)).toBe(990_000);
  });

  it('clamps negative amounts to zero, like the month summary', () => {
    const movements = [
      mv({ dateISO: '2026-07-02', type: 'expense', categoryId: 'ocio', amountCents: -500 }),
    ];
    expect(accumulatedBalanceCents(movements, '2026-07')).toBe(0);
  });

  it('can go negative when spend outruns income', () => {
    const movements = [
      mv({ dateISO: '2026-07-02', type: 'expense', categoryId: 'ocio', amountCents: 50_000 }),
    ];
    expect(accumulatedBalanceCents(movements, '2026-07')).toBe(-50_000);
  });
});

describe('accumulatedSeries', () => {
  it('returns a running total per month, oldest first', () => {
    const points = accumulatedSeries(scenario, '2026-07', 3);
    expect(points.map((p) => p.monthKey)).toEqual(['2026-05', '2026-06', '2026-07']);
    expect(points.map((p) => p.balanceCents)).toEqual([
      2_000_000,
      2_000_000 + 2_094_525,
      2_000_000 + 2_094_525 + 2_494_525,
    ]);
    // Each point also carries its own month's cash flow.
    expect(points.map((p) => p.netCents)).toEqual([2_000_000, 2_094_525, 2_494_525]);
  });

  it('folds pre-window history into the opening level so the window still totals right', () => {
    // A 2-month window ending in July: May's +2_000_000 predates the window
    // and must seed June's running level rather than vanish.
    const points = accumulatedSeries(scenario, '2026-07', 2);
    expect(points.map((p) => p.monthKey)).toEqual(['2026-06', '2026-07']);
    expect(points[0].netCents).toBe(2_094_525); // June alone
    expect(points[0].balanceCents).toBe(2_000_000 + 2_094_525); // includes May
    expect(points[1].balanceCents).toBe(2_000_000 + 2_094_525 + 2_494_525);
  });

  it('shows empty months as flat running levels (net 0, balance carried)', () => {
    const movements = [
      mv({ dateISO: '2026-05-10', type: 'income', categoryId: 'salario', amountCents: 100_000 }),
    ];
    const points = accumulatedSeries(movements, '2026-07', 3);
    expect(points.map((p) => [p.monthKey, p.netCents, p.balanceCents])).toEqual([
      ['2026-05', 100_000, 100_000],
      ['2026-06', 0, 100_000],
      ['2026-07', 0, 100_000],
    ]);
  });

  it('crosses the year boundary in the window keys', () => {
    const points = accumulatedSeries([], '2027-01', 3);
    expect(points.map((p) => p.monthKey)).toEqual(['2026-11', '2026-12', '2027-01']);
  });

  it('honors the opening balance in the earliest running level', () => {
    const movements = [
      mv({ dateISO: '2026-07-05', type: 'income', categoryId: 'salario', amountCents: 100_000 }),
    ];
    const points = accumulatedSeries(movements, '2026-07', 1, 500_000);
    expect(points[0].balanceCents).toBe(600_000);
  });
});
