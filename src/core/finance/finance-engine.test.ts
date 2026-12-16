import { describe, expect, it } from 'vitest';

import { allExpenseSummaries, availableMonthKeys, monthKeyOf, summarizeMonth } from './finance-engine';
import type { Budget, Movement } from './types';

let seq = 0;
function mv(
  partial: Pick<Movement, 'dateISO' | 'type' | 'categoryId' | 'amountCents'> & Partial<Movement>,
): Movement {
  seq += 1;
  return { id: `mv-${seq}`, concept: '', status: 'paid', ...partial };
}

describe('monthKeyOf', () => {
  it('derives YYYY-MM from an ISO date', () => {
    expect(monthKeyOf('2026-07-10')).toBe('2026-07');
  });
});

describe('availableMonthKeys', () => {
  it('always includes the current month, even without movements', () => {
    expect(availableMonthKeys([], '2026-07')).toEqual(['2026-07']);
  });

  it('dedupes, sorts descending and caps at the limit (recent months win)', () => {
    const movements = [
      '2026-01-10',
      '2026-02-10',
      '2026-03-10',
      '2026-03-20',
      '2026-04-10',
      '2026-05-10',
      '2026-06-10',
      '2026-08-01',
    ].map((dateISO) => mv({ dateISO, type: 'expense', categoryId: 'ocio', amountCents: 100 }));

    expect(availableMonthKeys(movements, '2026-09')).toEqual([
      '2026-09',
      '2026-08',
      '2026-06',
      '2026-05',
      '2026-04',
      '2026-03',
    ]);
  });
});

describe('summarizeMonth', () => {
  it('yields a zeroed summary with the full expense catalog on an empty month', () => {
    const summary = summarizeMonth([], [], '2026-07');

    expect(summary.incomeCents).toBe(0);
    expect(summary.expenseCents).toBe(0);
    expect(summary.savingsCents).toBe(0);
    expect(summary.balanceCents).toBe(0);
    expect(summary.remainingCents).toBe(0);
    expect(summary.budgetUsage).toEqual({ budgetedCents: 0, spentCents: 0, percent: null });
    expect(summary.pending).toEqual({ count: 0, amountCents: 0 });
    expect(summary.overBudgetCategoryIds).toEqual([]);
    expect(summary.incomes).toEqual([]);
    expect(summary.savings).toEqual([]);
    // The budget table shows every catalog row even without movements.
    expect(summary.fixedExpenses.map((s) => s.categoryId).sort()).toEqual([
      'deuda',
      'educacion',
      'servicios',
      'vivienda',
    ]);
    expect(summary.variableExpenses).toHaveLength(5);
  });

  it('totals by type, keeps remaining = income − expense − savings, and counts pendings', () => {
    const movements = [
      mv({ dateISO: '2026-07-01', type: 'income', categoryId: 'salario', amountCents: 340000 }),
      mv({
        dateISO: '2026-07-03',
        type: 'expense',
        categoryId: 'alimentacion',
        amountCents: 12345,
        status: 'pending',
      }),
      mv({ dateISO: '2026-07-05', type: 'saving', categoryId: 'ahorro', amountCents: 50000 }),
      // Another month: must not leak in.
      mv({ dateISO: '2026-06-30', type: 'expense', categoryId: 'ocio', amountCents: 99999 }),
    ];

    const summary = summarizeMonth(movements, [], '2026-07');

    expect(summary.incomeCents).toBe(340000);
    expect(summary.expenseCents).toBe(12345);
    expect(summary.savingsCents).toBe(50000);
    expect(summary.balanceCents).toBe(340000 - 12345);
    expect(summary.remainingCents).toBe(340000 - 12345 - 50000);
    // Pending movements are committed money: they count in totals AND in the check.
    expect(summary.pending).toEqual({ count: 1, amountCents: 12345 });
  });

  it('clamps negative amounts to zero instead of corrupting totals', () => {
    const summary = summarizeMonth(
      [mv({ dateISO: '2026-07-01', type: 'expense', categoryId: 'ocio', amountCents: -500 })],
      [],
      '2026-07',
    );
    expect(summary.expenseCents).toBe(0);
  });

  it('compares budget vs real: deviation, over-budget list and usage percent', () => {
    const budgets: Budget[] = [
      { monthKey: '2026-07', categoryId: 'alimentacion', amountCents: 40000 },
      { monthKey: '2026-07', categoryId: 'vivienda', amountCents: 100000 },
      { monthKey: '2026-07', categoryId: 'transporte', amountCents: 5000 },
      // Another month: ignored.
      { monthKey: '2026-06', categoryId: 'ocio', amountCents: 1 },
    ];
    const movements = [
      mv({ dateISO: '2026-07-02', type: 'expense', categoryId: 'alimentacion', amountCents: 45000 }),
      mv({ dateISO: '2026-07-03', type: 'expense', categoryId: 'vivienda', amountCents: 100000 }),
      // Unbudgeted spend: not part of budget usage.
      mv({ dateISO: '2026-07-04', type: 'expense', categoryId: 'ocio', amountCents: 7000 }),
    ];

    const summary = summarizeMonth(movements, budgets, '2026-07');
    const alimentacion = summary.variableExpenses.find((s) => s.categoryId === 'alimentacion')!;
    const vivienda = summary.fixedExpenses.find((s) => s.categoryId === 'vivienda')!;
    const ocio = summary.variableExpenses.find((s) => s.categoryId === 'ocio')!;

    expect(alimentacion.deviationCents).toBe(5000);
    // Spending exactly the budget is NOT over budget.
    expect(vivienda.deviationCents).toBe(0);
    expect(ocio.budgetCents).toBeNull();
    expect(summary.overBudgetCategoryIds).toEqual(['alimentacion']);
    // Only budgeted categories count: (45000+100000+0) / (40000+100000+5000).
    expect(summary.budgetUsage.budgetedCents).toBe(145000);
    expect(summary.budgetUsage.spentCents).toBe(145000);
    expect(summary.budgetUsage.percent).toBe(100);
  });

  it('splits expenses into fixed and variable groups, sorted by spend', () => {
    const movements = [
      mv({ dateISO: '2026-07-01', type: 'expense', categoryId: 'ocio', amountCents: 3000 }),
      mv({ dateISO: '2026-07-02', type: 'expense', categoryId: 'alimentacion', amountCents: 9000 }),
      mv({ dateISO: '2026-07-03', type: 'expense', categoryId: 'servicios', amountCents: 2000 }),
    ];
    const summary = summarizeMonth(movements, [], '2026-07');

    expect(summary.fixedExpenses[0].categoryId).toBe('servicios');
    expect(summary.variableExpenses[0].categoryId).toBe('alimentacion');
    expect(summary.variableExpenses[1].categoryId).toBe('ocio');
    expect(allExpenseSummaries(summary)).toHaveLength(9);
  });

  it('lists only active income/saving categories', () => {
    const summary = summarizeMonth(
      [mv({ dateISO: '2026-07-01', type: 'income', categoryId: 'negocio', amountCents: 1000 })],
      [],
      '2026-07',
    );
    expect(summary.incomes.map((s) => s.categoryId)).toEqual(['negocio']);
    expect(summary.savings).toEqual([]);
  });
});

describe('summarizeMonth — saving withdrawals', () => {
  it('nets withdrawals out of the savings total and the remaining money', () => {
    const movements = [
      mv({ dateISO: '2026-07-01', type: 'income', categoryId: 'salario', amountCents: 300000 }),
      mv({ dateISO: '2026-07-05', type: 'expense', categoryId: 'ocio', amountCents: 50000 }),
      mv({ dateISO: '2026-07-10', type: 'saving', categoryId: 'ahorro', amountCents: 50000 }),
      mv({ dateISO: '2026-07-20', type: 'saving', categoryId: 'retiroAhorro', amountCents: 20000 }),
    ];
    const summary = summarizeMonth(movements, [], '2026-07');

    expect(summary.savingsCents).toBe(30000);
    expect(summary.remainingCents).toBe(300000 - 50000 - 30000);
    // The withdrawal shows as its own negative row, so rows sum to the total.
    expect(summary.savings.map((s) => [s.categoryId, s.actualCents])).toEqual([
      ['ahorro', 50000],
      ['retiroAhorro', -20000],
    ]);
  });

  it('a month with only withdrawals has negative net savings', () => {
    const movements = [
      mv({ dateISO: '2026-07-10', type: 'saving', categoryId: 'retiroAhorro', amountCents: 20000 }),
    ];
    const summary = summarizeMonth(movements, [], '2026-07');
    expect(summary.savingsCents).toBe(-20000);
    // Money coming back from savings raises the remaining money.
    expect(summary.remainingCents).toBe(20000);
  });
});
