import { describe, expect, it } from 'vitest';

import { evaluateHierarchy } from './evaluate-hierarchy';
import { ladderRingPercent, ladderRingSegments } from './ring';
import type { FinancialSnapshot, HierarchyEvaluation } from './types';

const baseSnapshot: FinancialSnapshot = {
  monthlyExpensesCents: 100_000,
  savingsCents: 0,
  expensiveDebtCents: 0,
  monthlySalaryCents: null,
  debtMonthlyPaymentCents: null,
  investsMonthly: false,
  updatedAt: '2026-07-11T00:00:00.000Z',
};

describe('ladderRingSegments', () => {
  it('lays out five contiguous equal segments covering the full turn', () => {
    const segments = ladderRingSegments(evaluateHierarchy(baseSnapshot));

    expect(segments).toHaveLength(5);
    expect(segments[0].start).toBe(0);
    expect(segments[4].end).toBe(1);
    for (const segment of segments) {
      expect(segment.end - segment.start).toBeCloseTo(0.2, 10);
    }
    for (let i = 1; i < segments.length; i++) {
      expect(segments[i].start).toBeCloseTo(segments[i - 1].end, 10);
    }
  });

  it('fills the current level proportionally and locked levels not at all', () => {
    // €450 saved of the €1,000 cushion; no debt, so level 2 is completed and
    // level 3 is locked even though the engine knows partial progress for it.
    const segments = ladderRingSegments(
      evaluateHierarchy({ ...baseSnapshot, savingsCents: 45_000 }),
    );

    const [cushion, debts, emergency, future, goals] = segments;
    expect(cushion.state).toBe('current');
    expect(cushion.fillEnd).toBeCloseTo(0.45 * 0.2, 10);
    expect(cushion.indeterminate).toBe(false);

    expect(debts.state).toBe('completed');
    expect(debts.fillEnd).toBe(debts.end);

    expect(emergency.state).toBe('locked');
    expect(emergency.fillEnd).toBe(emergency.start);
    expect(future.fillEnd).toBe(future.start);
    expect(goals.fillEnd).toBe(goals.start);
  });

  it('marks the current level indeterminate when its progress is not measurable', () => {
    // Cushion done but expensive debt pending: level 2 has no known starting
    // total, so its fill is a full-segment pin, never a ratio.
    const segments = ladderRingSegments(
      evaluateHierarchy({ ...baseSnapshot, savingsCents: 200_000, expensiveDebtCents: 50_000 }),
    );

    const debts = segments[1];
    expect(debts.state).toBe('current');
    expect(debts.indeterminate).toBe(true);
    expect(debts.fillEnd).toBe(debts.end);
  });

  it('clamps out-of-range progress into the segment', () => {
    const evaluation: HierarchyEvaluation = {
      currentLevelId: 'starterCushion',
      levels: [
        {
          id: 'starterCushion',
          index: 1,
          state: 'current',
          progress: 1.2,
          targetCents: 100_000,
          remainingCents: 0,
        },
      ],
    };

    const [segment] = ladderRingSegments(evaluation);
    expect(segment.fillEnd).toBe(segment.end);
  });
});

describe('ladderRingPercent', () => {
  it('rounds the current level progress to whole percent', () => {
    expect(ladderRingPercent(evaluateHierarchy({ ...baseSnapshot, savingsCents: 45_600 }))).toBe(
      46,
    );
  });

  it('is null when the current level has no measurable progress', () => {
    // Goals reached: everything before level 5 is completed; goals never
    // carries a ratio.
    const evaluation = evaluateHierarchy({
      ...baseSnapshot,
      savingsCents: 700_000,
      investsMonthly: true,
    });
    expect(evaluation.currentLevelId).toBe('goals');
    expect(ladderRingPercent(evaluation)).toBeNull();
  });
});
