import { describe, expect, it } from 'vitest';

import { evaluateHierarchy } from './evaluate-hierarchy';
import {
  EMERGENCY_FUND_MONTHS,
  STARTER_CUSHION_TARGET_CENTS,
  type FinancialSnapshot,
} from './types';

function snapshot(partial: Partial<FinancialSnapshot> = {}): FinancialSnapshot {
  return {
    monthlyExpensesCents: 100000,
    savingsCents: 0,
    expensiveDebtCents: 0,
    monthlySalaryCents: null,
    debtMonthlyPaymentCents: null,
    investsMonthly: false,
    updatedAt: '2026-07-10T00:00:00.000Z',
    ...partial,
  };
}

describe('evaluateHierarchy', () => {
  it('a fresh user starts at the starter cushion with measurable progress', () => {
    const evaluation = evaluateHierarchy(snapshot({ savingsCents: 25000 }));
    const [cushion] = evaluation.levels;

    expect(evaluation.currentLevelId).toBe('starterCushion');
    expect(cushion).toMatchObject({
      state: 'current',
      index: 1,
      progress: 0.25,
      targetCents: STARTER_CUSHION_TARGET_CENTS,
      remainingCents: 75000,
    });
    // Levels are judged independently: no debt = level 2 already completed,
    // while the rest of the ladder stays locked behind the current level.
    expect(evaluation.levels.map((level) => level.state)).toEqual([
      'current',
      'completed',
      'locked',
      'locked',
      'locked',
    ]);
  });

  it('expensive debt blocks level 2 with no measurable ratio (unknown starting total)', () => {
    const evaluation = evaluateHierarchy(
      snapshot({ savingsCents: STARTER_CUSHION_TARGET_CENTS, expensiveDebtCents: 40000 }),
    );
    const debts = evaluation.levels[1];

    expect(evaluation.currentLevelId).toBe('expensiveDebts');
    expect(debts).toMatchObject({ state: 'current', progress: null, remainingCents: 40000 });
  });

  it('emergency fund targets 6 months of essential expenses', () => {
    const evaluation = evaluateHierarchy(
      snapshot({ savingsCents: 300000, monthlyExpensesCents: 100000 }),
    );
    const fund = evaluation.levels[2];

    expect(evaluation.currentLevelId).toBe('emergencyFund');
    expect(fund).toMatchObject({
      state: 'current',
      progress: 0.5,
      targetCents: EMERGENCY_FUND_MONTHS * 100000,
      remainingCents: 300000,
    });
  });

  it('emergency fund has no target without known monthly expenses', () => {
    const evaluation = evaluateHierarchy(
      snapshot({ savingsCents: 300000, monthlyExpensesCents: 0 }),
    );
    expect(evaluation.levels[2]).toMatchObject({
      state: 'current',
      progress: null,
      targetCents: null,
      remainingCents: null,
    });
  });

  it('null expenses (no override, nothing derived) behave like unknown', () => {
    const evaluation = evaluateHierarchy(
      snapshot({ savingsCents: 300000, monthlyExpensesCents: null }),
    );
    expect(evaluation.levels[2]).toMatchObject({
      state: 'current',
      progress: null,
      targetCents: null,
      remainingCents: null,
    });
  });

  it('a null investsMonthly (automatic, nothing measured) behaves like false', () => {
    const evaluation = evaluateHierarchy(snapshot({ investsMonthly: null }));
    expect(evaluation.levels[3]).toMatchObject({ state: 'locked', progress: 0 });
  });

  it("'goals' is never completed, so a current level always exists", () => {
    const evaluation = evaluateHierarchy(
      snapshot({ savingsCents: 999999999, investsMonthly: true }),
    );

    expect(evaluation.currentLevelId).toBe('goals');
    expect(evaluation.levels.slice(0, 4).every((level) => level.state === 'completed')).toBe(true);
    expect(evaluation.levels[4].state).toBe('current');
  });

  it('level 2 gains a measured ratio when the debts registry supplies one', () => {
    const base = snapshot({
      savingsCents: STARTER_CUSHION_TARGET_CENTS,
      expensiveDebtCents: 40000,
    });
    const measured = evaluateHierarchy(base, { expensiveDebtProgress: 0.6 });
    expect(measured.levels[1]).toMatchObject({ state: 'current', progress: 0.6 });

    // Out-of-range ratios clamp; null keeps the indeterminate pin; a paid-off
    // level ignores the option and stays fully completed.
    expect(evaluateHierarchy(base, { expensiveDebtProgress: 1.4 }).levels[1].progress).toBe(1);
    expect(evaluateHierarchy(base, { expensiveDebtProgress: null }).levels[1].progress).toBeNull();
    const paid = evaluateHierarchy(snapshot(), { expensiveDebtProgress: 0.4 });
    expect(paid.levels[1]).toMatchObject({ state: 'completed', progress: 1 });
  });

  it('supports per-currency cushion targets via options', () => {
    const evaluation = evaluateHierarchy(snapshot({ savingsCents: 500000 }), {
      starterCushionTargetCents: 1000000, // NOK 10.000
    });
    expect(evaluation.levels[0]).toMatchObject({ progress: 0.5, targetCents: 1000000 });
  });

  it('clamps negative money inputs to zero instead of crashing', () => {
    const evaluation = evaluateHierarchy(
      snapshot({ savingsCents: -5, expensiveDebtCents: -5, monthlyExpensesCents: -5 }),
    );
    expect(evaluation.currentLevelId).toBe('starterCushion');
    expect(evaluation.levels[0].progress).toBe(0);
    expect(evaluation.levels[1].state).toBe('completed'); // no (negative) debt
  });

  it('level 5 gains a measured ratio when the goals registry supplies one', () => {
    const base = snapshot({ savingsCents: 999999999, investsMonthly: true });
    const measured = evaluateHierarchy(base, { goalsProgress: 0.5 });
    expect(measured.currentLevelId).toBe('goals');
    expect(measured.levels[4]).toMatchObject({ state: 'current', progress: 0.5 });

    // No option (or an explicit null) keeps the indeterminate pin.
    expect(evaluateHierarchy(base).levels[4].progress).toBeNull();
    expect(evaluateHierarchy(base, { goalsProgress: null }).levels[4].progress).toBeNull();
    // Out-of-range ratios clamp instead of leaking past the ring.
    expect(evaluateHierarchy(base, { goalsProgress: 1.4 }).levels[4].progress).toBe(1);
    expect(evaluateHierarchy(base, { goalsProgress: -0.4 }).levels[4].progress).toBe(0);
  });

  it('a fully funded goals ratio still never completes level 5', () => {
    // There can always be another goal: with levels 1–4 complete the ladder
    // keeps pointing at goals as the current level even at 100 %.
    const funded = evaluateHierarchy(snapshot({ savingsCents: 999999999, investsMonthly: true }), {
      goalsProgress: 1,
    });
    expect(funded.currentLevelId).toBe('goals');
    expect(funded.levels[4]).toMatchObject({ state: 'current', progress: 1 });
    expect(funded.levels.slice(0, 4).every((level) => level.state === 'completed')).toBe(true);

    // The measured ratio never reshuffles which level is current either: an
    // earlier current level stays current, and goals stays locked behind it.
    const early = evaluateHierarchy(snapshot({ savingsCents: 25000 }), { goalsProgress: 0.8 });
    expect(early.currentLevelId).toBe('starterCushion');
    expect(early.levels[4]).toMatchObject({ state: 'locked', progress: 0.8 });
  });
});
