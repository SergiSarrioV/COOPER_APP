import { describe, expect, it } from 'vitest';

import { buildWaterfall, expenseShares, monthlySeries } from './chart-data';
import { summarizeMonth } from './finance-engine';
import type { Movement } from './types';

let seq = 0;
function mv(
  partial: Pick<Movement, 'dateISO' | 'type' | 'categoryId' | 'amountCents'> & Partial<Movement>,
): Movement {
  seq += 1;
  return { id: `mv-${seq}`, concept: '', status: 'paid', ...partial };
}

describe('monthlySeries', () => {
  it('covers exactly `count` months ending at endMonthKey, oldest first, zero-filling gaps', () => {
    const movements = [
      mv({ dateISO: '2025-12-10', type: 'income', categoryId: 'salario', amountCents: 5000 }),
      mv({ dateISO: '2026-02-01', type: 'expense', categoryId: 'ocio', amountCents: 1000 }),
      mv({ dateISO: '2026-02-15', type: 'saving', categoryId: 'ahorro', amountCents: 500 }),
      // Outside the window: ignored.
      mv({ dateISO: '2025-10-01', type: 'income', categoryId: 'salario', amountCents: 99999 }),
    ];

    const series = monthlySeries(movements, '2026-02', 4);

    expect(series.map((month) => month.monthKey)).toEqual([
      '2025-11',
      '2025-12',
      '2026-01',
      '2026-02',
    ]);
    expect(series[0]).toMatchObject({ incomeCents: 0, expenseCents: 0, savingsCents: 0 });
    expect(series[1].incomeCents).toBe(5000);
    expect(series[2]).toMatchObject({ incomeCents: 0, expenseCents: 0 });
    expect(series[3]).toMatchObject({ expenseCents: 1000, savingsCents: 500, remainingCents: -1500 });
  });
});

describe('buildWaterfall', () => {
  const movements = [
    mv({ dateISO: '2026-07-01', type: 'income', categoryId: 'salario', amountCents: 100000 }),
    mv({ dateISO: '2026-07-02', type: 'expense', categoryId: 'vivienda', amountCents: 30000 }),
    mv({ dateISO: '2026-07-03', type: 'expense', categoryId: 'alimentacion', amountCents: 20000 }),
    mv({ dateISO: '2026-07-04', type: 'expense', categoryId: 'transporte', amountCents: 10000 }),
    mv({ dateISO: '2026-07-05', type: 'expense', categoryId: 'ocio', amountCents: 5000 }),
    mv({ dateISO: '2026-07-06', type: 'expense', categoryId: 'salud', amountCents: 4000 }),
    mv({ dateISO: '2026-07-07', type: 'expense', categoryId: 'servicios', amountCents: 3000 }),
    mv({ dateISO: '2026-07-08', type: 'expense', categoryId: 'educacion', amountCents: 2000 }),
    mv({ dateISO: '2026-07-09', type: 'saving', categoryId: 'ahorro', amountCents: 6000 }),
  ];
  const summary = summarizeMonth(movements, [], '2026-07');

  it('orders income → top expenses desc → others → savings → remaining total', () => {
    const waterfall = buildWaterfall(summary);

    expect(waterfall.steps.map((step) => step.id)).toEqual([
      'income',
      'vivienda',
      'alimentacion',
      'transporte',
      'ocio',
      'salud',
      'others', // servicios + educacion grouped
      'ahorro',
      'remaining',
    ]);
    const others = waterfall.steps.find((step) => step.id === 'others')!;
    expect(others.deltaCents).toBe(-5000);
  });

  it('keeps the running level continuous and the total equal to the remaining', () => {
    const waterfall = buildWaterfall(summary);
    const [total] = waterfall.steps.slice(-1);

    for (let i = 1; i < waterfall.steps.length - 1; i += 1) {
      expect(waterfall.steps[i].levelStartCents).toBe(waterfall.steps[i - 1].levelEndCents);
    }
    expect(total).toMatchObject({
      kind: 'total',
      levelStartCents: 0,
      levelEndCents: summary.remainingCents,
      deltaCents: 20000, // 100000 − 74000 − 6000
    });
    expect(waterfall.maxCents).toBe(100000);
    expect(waterfall.minCents).toBe(0);
  });

  it('honors maxExpenseSteps and omits the income step on a zero-income month', () => {
    const waterfall = buildWaterfall(summary, 2);
    expect(waterfall.steps.map((step) => step.id)).toEqual([
      'income',
      'vivienda',
      'alimentacion',
      'others',
      'ahorro',
      'remaining',
    ]);

    const noIncome = buildWaterfall(summarizeMonth(movements.slice(1), [], '2026-07'));
    expect(noIncome.steps[0].kind).toBe('decrease');
    expect(noIncome.minCents).toBeLessThan(0);
  });
});

describe('expenseShares', () => {
  it('splits by category with rounded percents and a grouped tail', () => {
    const summary = summarizeMonth(
      [
        mv({ dateISO: '2026-07-01', type: 'expense', categoryId: 'vivienda', amountCents: 7500 }),
        mv({ dateISO: '2026-07-02', type: 'expense', categoryId: 'ocio', amountCents: 2500 }),
      ],
      [],
      '2026-07',
    );

    expect(expenseShares(summary)).toEqual([
      { id: 'vivienda', amountCents: 7500, percent: 75 },
      { id: 'ocio', amountCents: 2500, percent: 25 },
    ]);
    expect(expenseShares(summary, 1)).toEqual([
      { id: 'vivienda', amountCents: 7500, percent: 75 },
      { id: 'others', amountCents: 2500, percent: 25 },
    ]);
  });

  it('is empty when the month has no expenses', () => {
    expect(expenseShares(summarizeMonth([], [], '2026-07'))).toEqual([]);
  });
});

describe('saving withdrawals in charts', () => {
  it('monthlySeries nets withdrawals out of the savings totals', () => {
    const movements = [
      mv({ dateISO: '2026-07-10', type: 'saving', categoryId: 'ahorro', amountCents: 50000 }),
      mv({ dateISO: '2026-07-20', type: 'saving', categoryId: 'retiroAhorro', amountCents: 20000 }),
    ];
    const series = monthlySeries(movements, '2026-07', 1);
    expect(series[0].savingsCents).toBe(30000);
    expect(series[0].remainingCents).toBe(-30000);
  });

  it('buildWaterfall renders a withdrawal as a rising step and stays consistent', () => {
    const movements = [
      mv({ dateISO: '2026-07-01', type: 'income', categoryId: 'salario', amountCents: 100000 }),
      mv({ dateISO: '2026-07-10', type: 'saving', categoryId: 'ahorro', amountCents: 40000 }),
      mv({ dateISO: '2026-07-20', type: 'saving', categoryId: 'retiroAhorro', amountCents: 15000 }),
    ];
    const waterfall = buildWaterfall(summarizeMonth(movements, [], '2026-07'));
    const withdrawal = waterfall.steps.find((step) => step.id === 'retiroAhorro')!;

    expect(withdrawal.kind).toBe('saving');
    expect(withdrawal.deltaCents).toBe(15000);
    expect(withdrawal.levelEndCents).toBe(withdrawal.levelStartCents + 15000);

    // The running level must land exactly on the total bar's remaining.
    const total = waterfall.steps.at(-1)!;
    const lastRunning = waterfall.steps.at(-2)!;
    expect(total.kind).toBe('total');
    expect(lastRunning.levelEndCents).toBe(total.deltaCents);
  });
});
