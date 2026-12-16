import { describe, expect, it } from 'vitest';

import { summarizeMonth } from '../finance/finance-engine';
import type { Budget, Movement } from '../finance/types';
import { buildWidgetSummary, type BuildWidgetSummaryOptions } from './widget-summary';

const OPTIONS: BuildWidgetSummaryOptions = {
  monthLabel: 'julio de 2026',
  updatedAtISO: '2026-07-10T12:00:00.000Z',
  language: 'es',
  theme: 'system',
  labels: {
    remaining: 'Dinero restante',
    income: 'Ingresos',
    expense: 'Gastos',
    saving: 'Ahorros',
    budgetUsed: 'Presupuesto usado',
    accumulated: 'Acumulado',
    expenseShare: 'Reparto de gastos',
    check: 'Check del mes',
    ladder: 'Escalera',
    goals: 'Objetivos',
  },
  pendingClose: null,
  accumulatedCents: 0,
  check: null,
  ladder: null,
  goals: null,
  expenseShares: [],
  formatCents: (cents) => `${(cents / 100).toFixed(2)} €`,
  formatPercent: (percent) => `${percent} %`,
};

function movement(partial: Partial<Movement> & Pick<Movement, 'type' | 'amountCents'>): Movement {
  return {
    id: `mv-${Math.abs(partial.amountCents)}-${partial.type}`,
    dateISO: '2026-07-05',
    categoryId: partial.type === 'income' ? 'salario' : partial.type === 'saving' ? 'ahorro' : 'ocio',
    concept: '',
    status: 'paid',
    ...partial,
  };
}

describe('buildWidgetSummary', () => {
  it('maps the month totals and formats every figure with the injected formatter', () => {
    const movements = [
      movement({ type: 'income', amountCents: 300_000 }),
      movement({ type: 'expense', amountCents: 120_050 }),
      movement({ type: 'saving', amountCents: 50_000 }),
    ];
    const summary = buildWidgetSummary(summarizeMonth(movements, [], '2026-07'), OPTIONS);

    expect(summary.schemaVersion).toBe(1);
    expect(summary.monthKey).toBe('2026-07');
    expect(summary.monthLabel).toBe('julio de 2026');
    expect(summary.income).toEqual({ cents: 300_000, formatted: '3000.00 €' });
    expect(summary.expense).toEqual({ cents: 120_050, formatted: '1200.50 €' });
    expect(summary.saving).toEqual({ cents: 50_000, formatted: '500.00 €' });
    // Dinero restante = ingresos − gastos − ahorros.
    expect(summary.remaining).toEqual({ cents: 129_950, formatted: '1299.50 €' });
  });

  it('formats a negative remaining (spent more than earned)', () => {
    const movements = [
      movement({ type: 'income', amountCents: 10_000 }),
      movement({ type: 'expense', amountCents: 25_000 }),
    ];
    const summary = buildWidgetSummary(summarizeMonth(movements, [], '2026-07'), OPTIONS);
    expect(summary.remaining.cents).toBe(-15_000);
    expect(summary.remaining.formatted).toBe('-150.00 €');
  });

  it('has a null budget when no category is budgeted', () => {
    const summary = buildWidgetSummary(summarizeMonth([], [], '2026-07'), OPTIONS);
    expect(summary.budget).toBeNull();
  });

  it('carries the monthly-close nudge verbatim, and null when nothing is waiting', () => {
    expect(buildWidgetSummary(summarizeMonth([], [], '2026-07'), OPTIONS).pendingClose).toBeNull();

    const nudge = { monthKey: '2026-06', label: 'junio de 2026 sin cerrar' };
    const summary = buildWidgetSummary(summarizeMonth([], [], '2026-07'), {
      ...OPTIONS,
      pendingClose: nudge,
    });
    expect(summary.pendingClose).toEqual(nudge);
  });

  it('reports budget usage within budget (uncapped percent, proportional ratio)', () => {
    const budgets: Budget[] = [{ monthKey: '2026-07', categoryId: 'ocio', amountCents: 100_000 }];
    const movements = [movement({ type: 'expense', amountCents: 82_000, categoryId: 'ocio' })];
    const summary = buildWidgetSummary(summarizeMonth(movements, budgets, '2026-07'), OPTIONS);

    expect(summary.budget).toEqual({ percent: 82, formatted: '82 %', ratio: 0.82, over: false });
  });

  it('caps the bar ratio at 1 and flags over-budget months', () => {
    const budgets: Budget[] = [{ monthKey: '2026-07', categoryId: 'ocio', amountCents: 100_000 }];
    const movements = [movement({ type: 'expense', amountCents: 130_000, categoryId: 'ocio' })];
    const summary = buildWidgetSummary(summarizeMonth(movements, budgets, '2026-07'), OPTIONS);

    expect(summary.budget?.percent).toBe(130);
    expect(summary.budget?.ratio).toBe(1);
    expect(summary.budget?.over).toBe(true);
  });

  it('carries the app theme preference so the widget can match it', () => {
    expect(buildWidgetSummary(summarizeMonth([], [], '2026-07'), OPTIONS).theme).toBe('system');
    const dark = buildWidgetSummary(summarizeMonth([], [], '2026-07'), { ...OPTIONS, theme: 'dark' });
    expect(dark.theme).toBe('dark');
  });

  it('formats the accumulated balance and defaults the large-widget blocks to empty', () => {
    const summary = buildWidgetSummary(summarizeMonth([], [], '2026-07'), {
      ...OPTIONS,
      accumulatedCents: 512_340,
    });
    expect(summary.accumulated).toEqual({ cents: 512_340, formatted: '5123.40 €' });
    expect(summary.check).toBeNull();
    expect(summary.ladder).toBeNull();
    expect(summary.goals).toBeNull();
    expect(summary.expenseShares).toEqual([]);
  });

  it('nulls the accumulated block when it is gated (non-Pro viewer)', () => {
    const summary = buildWidgetSummary(summarizeMonth([], [], '2026-07'), {
      ...OPTIONS,
      accumulatedCents: null,
    });
    expect(summary.accumulated).toBeNull();
  });

  it('carries the check, ladder, goals and expense shares verbatim', () => {
    const check = {
      pendingCount: 2,
      overBudgetCount: 1,
      pendingLabel: '2 pagos pendientes',
      overBudgetLabel: '1 categoría pasada',
    };
    const ladder = { levelIndex: 3, levelName: 'Fondo de emergencia', progress: 0.4, caption: 'Nivel 3 de 5' };
    const goals = { ratio: 0.3, caption: 'Asignado 300 € de 1.000 €' };
    const expenseShares = [
      { label: 'Ocio', percent: 60, colorHex: '#FF5C00' },
      { label: 'Otros', percent: 40, colorHex: '#8A8A8A' },
    ];
    const summary = buildWidgetSummary(summarizeMonth([], [], '2026-07'), {
      ...OPTIONS,
      check,
      ladder,
      goals,
      expenseShares,
    });
    expect(summary.check).toEqual(check);
    expect(summary.ladder).toEqual(ladder);
    expect(summary.goals).toEqual(goals);
    expect(summary.expenseShares).toEqual(expenseShares);
  });

  it('round-trips through JSON unchanged (the contract with the Swift decoder)', () => {
    const budgets: Budget[] = [{ monthKey: '2026-07', categoryId: 'ocio', amountCents: 50_000 }];
    const movements = [
      movement({ type: 'income', amountCents: 300_000 }),
      movement({ type: 'expense', amountCents: 20_000, categoryId: 'ocio' }),
    ];
    const summary = buildWidgetSummary(summarizeMonth(movements, budgets, '2026-07'), OPTIONS);
    expect(JSON.parse(JSON.stringify(summary))).toEqual(summary);
  });
});
