import { describe, expect, it } from 'vitest';

import { projectDebtPayoff, savingsGoalForSalary, savingsGoalProgress } from './projections';

describe('savingsGoalForSalary', () => {
  it('is 20% of the net salary (50/30/20), with exact multiples per period', () => {
    const goal = savingsGoalForSalary(3400000)!;
    expect(goal.monthlyCents).toBe(680000);
    expect(goal.quarterlyCents).toBe(680000 * 3);
    expect(goal.halfYearlyCents).toBe(680000 * 6);
    expect(goal.yearlyCents).toBe(680000 * 12);
  });

  it('rounds the monthly goal to whole cents and derives periods from it (no drift)', () => {
    const goal = savingsGoalForSalary(3333)!;
    expect(goal.monthlyCents).toBe(667); // round(666.6)
    expect(goal.yearlyCents).toBe(667 * 12);
  });

  it('is null without a positive salary', () => {
    expect(savingsGoalForSalary(null)).toBeNull();
    expect(savingsGoalForSalary(0)).toBeNull();
    expect(savingsGoalForSalary(-100)).toBeNull();
  });
});

describe('savingsGoalProgress', () => {
  it('measures the net savings logged in the month against the goal', () => {
    expect(savingsGoalProgress(680000, 340000)).toEqual({
      percent: 50,
      achievedCents: 340000,
    });
    expect(savingsGoalProgress(100000, 150000)).toEqual({
      percent: 150,
      achievedCents: 150000,
    });
  });

  it('never goes negative: net withdrawals sit at 0%', () => {
    expect(savingsGoalProgress(100000, -40000)).toEqual({ percent: 0, achievedCents: 0 });
  });

  it('is null without a positive goal', () => {
    expect(savingsGoalProgress(null, 100)).toBeNull();
    expect(savingsGoalProgress(0, 100)).toBeNull();
  });
});

describe('projectDebtPayoff', () => {
  it('a debt cleared in one payment ends the starting month', () => {
    expect(projectDebtPayoff(50000, 60000, '2026-07')).toEqual({
      paymentsCount: 1,
      payoffMonthKey: '2026-07',
    });
  });

  it('rounds payments up (the last one may be partial) and crosses years', () => {
    expect(projectDebtPayoff(100000, 30000, '2026-11')).toEqual({
      paymentsCount: 4, // ceil(100000/30000)
      payoffMonthKey: '2027-02',
    });
  });

  it('is null without debt, without a positive payment, or with a malformed month key', () => {
    expect(projectDebtPayoff(0, 30000, '2026-07')).toBeNull();
    expect(projectDebtPayoff(100000, null, '2026-07')).toBeNull();
    expect(projectDebtPayoff(100000, 0, '2026-07')).toBeNull();
    expect(projectDebtPayoff(100000, 30000, 'julio-2026')).toBeNull();
  });
});
