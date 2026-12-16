import { describe, expect, it } from 'vitest';

import type { Movement } from '../finance';
import { buildHierarchy, type BuildHierarchyInput } from './build-evaluation';
import { STARTER_CUSHION_TARGET_CENTS } from './types';
import type { FinancialSnapshot } from './types';

const SNAPSHOT: FinancialSnapshot = {
  savingsCents: 120_000,
  expensiveDebtCents: 0,
  monthlySalaryCents: 200_000,
  monthlyExpensesCents: 100_000,
  debtMonthlyPaymentCents: null,
  investsMonthly: true,
  updatedAt: '2026-07-01T00:00:00.000Z',
};

function baseInput(overrides: Partial<BuildHierarchyInput> = {}): BuildHierarchyInput {
  return {
    snapshot: SNAPSHOT,
    movements: [],
    closes: [],
    recurring: [],
    monthKey: '2026-07',
    starterCushionTargetCents: STARTER_CUSHION_TARGET_CENTS,
    expensiveDebtCents: 0,
    expensiveDebtProgress: null,
    goalsProgress: null,
    ...overrides,
  };
}

describe('buildHierarchy', () => {
  it('returns a null evaluation without a snapshot but still derives salary/pool', () => {
    const built = buildHierarchy(baseInput({ snapshot: null }));
    expect(built.evaluation).toBeNull();
    expect(built.savingsPoolCents).toBe(0);
    expect(built.ledgerDeltaCents).toBe(0);
    expect(built.resolvedExpensesCents).toBeNull();
  });

  it('evaluates the five levels and reports the current one', () => {
    // €1,200 saved clears the €1,000 starter cushion; no debt; emergency fund
    // needs 6× €1,000 essentials = €6,000, so it is the current level.
    const built = buildHierarchy(baseInput());
    expect(built.evaluation?.levels).toHaveLength(5);
    expect(built.evaluation?.levels[0].state).toBe('completed');
    expect(built.evaluation?.currentLevelId).toBe('emergencyFund');
    expect(built.savingsPoolCents).toBe(120_000);
  });

  it('adds Registro liquid savings on top of the baseline (ledger delta)', () => {
    const movements: Movement[] = [
      {
        id: 'mv-1',
        dateISO: '2026-07-05',
        type: 'saving',
        categoryId: 'ahorro',
        concept: '',
        status: 'paid',
        amountCents: 30_000,
      },
    ];
    const built = buildHierarchy(baseInput({ movements }));
    expect(built.ledgerDeltaCents).toBe(30_000);
    expect(built.savingsPoolCents).toBe(150_000);
  });

  it('passes the debts and goals progress straight through to the evaluation', () => {
    const built = buildHierarchy(
      baseInput({ expensiveDebtCents: 50_000, expensiveDebtProgress: 0.6, goalsProgress: 0.25 }),
    );
    // Level 2 (expensive debts) is not complete with outstanding debt, so it
    // becomes the current level and carries the measured ratio.
    expect(built.evaluation?.currentLevelId).toBe('expensiveDebts');
    expect(built.evaluation?.levels[1].progress).toBe(0.6);
    expect(built.evaluation?.levels[4].progress).toBe(0.25);
  });
});
