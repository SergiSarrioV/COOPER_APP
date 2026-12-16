import { describe, expect, it } from 'vitest';

import {
  activeGoals,
  assignedTotalCents,
  goalPace,
  goalProgress,
  goalsLevelProgress,
  goalsSummary,
  overAssignedCents,
  unassignedSavingsCents,
} from './goals-engine';
import type { Goal } from './types';

let seq = 0;
function goal(partial: Partial<Goal> = {}): Goal {
  seq += 1;
  return {
    id: `gl-${seq}`,
    name: `Meta ${seq}`,
    targetCents: 100_000,
    assignedCents: 0,
    dueMonthKey: null,
    achieved: false,
    updatedAt: '2026-07-12T10:00:00.000Z',
    ...partial,
  };
}

describe('activeGoals', () => {
  it('keeps only the goals still being pursued, in registry order', () => {
    const trip = goal();
    const archived = goal({ achieved: true });
    const home = goal();
    expect(activeGoals([trip, archived, home]).map((g) => g.id)).toEqual([trip.id, home.id]);
    expect(activeGoals([])).toEqual([]);
  });
});

describe('goalProgress', () => {
  it('is the funded ratio plus what remains toward the target', () => {
    expect(goalProgress(goal({ assignedCents: 40_000, targetCents: 100_000 }))).toEqual({
      ratio: 0.4,
      remainingCents: 60_000,
    });
  });

  it('clamps over-assignment at 1 with nothing remaining', () => {
    // The extra money is real, but this goal only needs its target.
    expect(goalProgress(goal({ assignedCents: 150_000, targetCents: 100_000 }))).toEqual({
      ratio: 1,
      remainingCents: 0,
    });
  });

  it('treats a negative assignment defensively as 0', () => {
    expect(goalProgress(goal({ assignedCents: -5, targetCents: 100_000 }))).toEqual({
      ratio: 0,
      remainingCents: 100_000,
    });
  });

  it('has no honest ratio without a positive target', () => {
    expect(goalProgress(goal({ targetCents: 0 }))).toEqual({ ratio: null, remainingCents: 0 });
    expect(goalProgress(goal({ targetCents: -100 }))).toEqual({ ratio: null, remainingCents: 0 });
  });
});

describe('assignedTotalCents', () => {
  it('sums only the active envelopes — achieved goals release their money', () => {
    const goals = [
      goal({ assignedCents: 30_000 }),
      goal({ assignedCents: 20_000 }),
      goal({ assignedCents: 99_000, achieved: true }),
      goal({ assignedCents: -5 }),
    ];
    expect(assignedTotalCents(goals)).toBe(50_000);
    expect(assignedTotalCents([])).toBe(0);
  });
});

describe('unassignedSavingsCents', () => {
  it('is the pot minus the active envelopes, floored at 0', () => {
    const goals = [goal({ assignedCents: 30_000 }), goal({ assignedCents: 20_000 })];
    expect(unassignedSavingsCents(goals, 80_000)).toBe(30_000);
    // Over-assigned: never a negative "unassigned" — the gap is reported by
    // overAssignedCents instead.
    expect(unassignedSavingsCents(goals, 40_000)).toBe(0);
    expect(unassignedSavingsCents([], 80_000)).toBe(80_000);
  });

  it('treats a negative pot defensively as empty', () => {
    expect(unassignedSavingsCents([goal({ assignedCents: 10_000 })], -5)).toBe(0);
  });
});

describe('overAssignedCents', () => {
  it('is the honesty gap when the pot falls below what was assigned', () => {
    const goals = [goal({ assignedCents: 30_000 }), goal({ assignedCents: 20_000 })];
    expect(overAssignedCents(goals, 80_000)).toBe(0);
    // Assignments are NEVER reduced silently: the gap is surfaced instead.
    expect(overAssignedCents(goals, 40_000)).toBe(10_000);
    expect(overAssignedCents(goals, -5)).toBe(50_000);
    expect(overAssignedCents([], 0)).toBe(0);
  });

  it('ignores achieved goals: their slice is already released', () => {
    expect(overAssignedCents([goal({ assignedCents: 90_000, achieved: true })], 0)).toBe(0);
  });
});

describe('goalsLevelProgress', () => {
  it('aggregates funded/target over the active goals with a positive target', () => {
    const goals = [
      goal({ assignedCents: 40_000, targetCents: 100_000 }),
      goal({ assignedCents: 40_000, targetCents: 100_000 }),
    ];
    expect(goalsLevelProgress(goals)).toBe(0.4);
  });

  it('is null with nothing honest to measure', () => {
    expect(goalsLevelProgress([])).toBeNull();
    expect(goalsLevelProgress([goal({ achieved: true, assignedCents: 50_000 })])).toBeNull();
    // A target of 0 has no ratio, so it cannot feed the aggregate either.
    expect(goalsLevelProgress([goal({ targetCents: 0 })])).toBeNull();
  });

  it('excludes achieved goals so the level reflects what is still pursued', () => {
    const goals = [
      goal({ assignedCents: 100_000, targetCents: 100_000, achieved: true }),
      goal({ assignedCents: 0, targetCents: 100_000 }),
    ];
    expect(goalsLevelProgress(goals)).toBe(0);
  });

  it('caps each goal at its own target so over-assignment never inflates the others', () => {
    const goals = [
      // 300k parked on a 100k goal must not "fund" the empty one below.
      goal({ assignedCents: 300_000, targetCents: 100_000 }),
      goal({ assignedCents: 0, targetCents: 100_000 }),
    ];
    expect(goalsLevelProgress(goals)).toBe(0.5);
    // Negative assignments clamp to 0 instead of dragging the ratio down.
    expect(goalsLevelProgress([goal({ assignedCents: -5, targetCents: 100_000 })])).toBe(0);
  });
});

describe('goalPace', () => {
  it('is inclusive like projectDebtPayoff: due == from means one month to act in', () => {
    const g = goal({ assignedCents: 40_000, targetCents: 100_000, dueMonthKey: '2026-07' });
    expect(goalPace(g, '2026-07')).toEqual({ monthsLeft: 1, neededMonthlyCents: 60_000 });
  });

  it('counts months across a year boundary on the key itself', () => {
    const g = goal({ assignedCents: 0, targetCents: 120_000, dueMonthKey: '2027-02' });
    expect(goalPace(g, '2026-11')).toEqual({ monthsLeft: 4, neededMonthlyCents: 30_000 });
  });

  it('rounds the monthly amount up so the pace never undershoots', () => {
    const g = goal({ assignedCents: 0, targetCents: 100_000, dueMonthKey: '2026-09' });
    // 100_000 over 3 months: ceil, not 33_333.33.
    expect(goalPace(g, '2026-07')).toEqual({ monthsLeft: 3, neededMonthlyCents: 33_334 });
  });

  it('is null when a past deadline leaves nothing honest to suggest', () => {
    const g = goal({ assignedCents: 0, targetCents: 100_000, dueMonthKey: '2026-06' });
    expect(goalPace(g, '2026-07')).toBeNull();
  });

  it('is null with nothing remaining, no deadline, or an achieved goal', () => {
    expect(
      goalPace(goal({ assignedCents: 100_000, targetCents: 100_000, dueMonthKey: '2027-01' }), '2026-07'),
    ).toBeNull();
    expect(goalPace(goal({ dueMonthKey: null }), '2026-07')).toBeNull();
    expect(goalPace(goal({ dueMonthKey: '2027-01', achieved: true }), '2026-07')).toBeNull();
  });

  it('is null on malformed month keys, on either side', () => {
    expect(goalPace(goal({ dueMonthKey: '2027-1' }), '2026-07')).toBeNull();
    expect(goalPace(goal({ dueMonthKey: 'pronto' }), '2026-07')).toBeNull();
    expect(goalPace(goal({ dueMonthKey: '2027-01' }), 'hoy')).toBeNull();
  });
});

describe('goalsSummary', () => {
  it('aggregates only active goals with a positive target', () => {
    const goals = [
      goal({ targetCents: 100_000, assignedCents: 25_000 }),
      goal({ targetCents: 50_000, assignedCents: 50_000, achieved: true }),
      goal({ targetCents: 0, assignedCents: 10_000 }),
    ];
    const summary = goalsSummary(goals);
    expect(summary.goals).toHaveLength(1);
    expect(summary.coveredCents).toBe(25_000);
    expect(summary.targetCents).toBe(100_000);
    expect(summary.ratio).toBe(0.25);
  });

  it('caps each goal at its own target and clamps negative assignments', () => {
    const goals = [
      // Over-assigned: covers its own 40k, never another goal's gap.
      goal({ targetCents: 40_000, assignedCents: 90_000 }),
      goal({ targetCents: 60_000, assignedCents: -5 }),
    ];
    const summary = goalsSummary(goals);
    expect(summary.coveredCents).toBe(40_000);
    expect(summary.targetCents).toBe(100_000);
    expect(summary.ratio).toBe(0.4);
  });

  it('sorts most funded first, registry order breaking ties', () => {
    const low = goal({ targetCents: 100_000, assignedCents: 10_000 });
    const high = goal({ targetCents: 100_000, assignedCents: 75_000 });
    const tie = goal({ targetCents: 200_000, assignedCents: 20_000 });
    const summary = goalsSummary([low, high, tie]);
    // low and tie share 10 %: low keeps its earlier registry position.
    expect(summary.goals.map((entry) => entry.id)).toEqual([high.id, low.id, tie.id]);
  });

  it('is empty (null ratio) with nothing to measure', () => {
    expect(goalsSummary([])).toEqual({ goals: [], coveredCents: 0, targetCents: 0, ratio: null });
    expect(goalsSummary([goal({ achieved: true })]).ratio).toBeNull();
  });

  it('agrees with the level-5 aggregate ratio by construction', () => {
    const goals = [
      goal({ targetCents: 100_000, assignedCents: 30_000 }),
      goal({ targetCents: 50_000, assignedCents: 60_000 }),
    ];
    expect(goalsSummary(goals).ratio).toBe(goalsLevelProgress(goals));
  });
});
