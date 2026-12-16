import { describe, expect, it } from 'vitest';

import {
  instanceDateISO,
  nextMonthKey,
  pendingInstances,
  previousMonthKey,
  recurringInstanceId,
  type RecurringMovement,
} from './recurring';

function template(partial: Partial<RecurringMovement> = {}): RecurringMovement {
  return {
    id: 'rc-1',
    type: 'expense',
    categoryId: 'vivienda',
    concept: 'Alquiler',
    amountCents: 90000,
    startISO: '2026-03-15',
    endMonthKey: null,
    materializedThrough: '2026-02',
    ...partial,
  };
}

describe('month key arithmetic', () => {
  it('advances and rewinds across year boundaries', () => {
    expect(nextMonthKey('2026-12')).toBe('2027-01');
    expect(nextMonthKey('2026-01')).toBe('2026-02');
    expect(previousMonthKey('2026-01')).toBe('2025-12');
    expect(previousMonthKey('2026-03')).toBe('2026-02');
  });
});

describe('instanceDateISO', () => {
  it('repeats the start day, clamped to shorter months', () => {
    const endOfMonth = template({ startISO: '2026-01-31' });
    expect(instanceDateISO(endOfMonth, '2026-07')).toBe('2026-07-31');
    expect(instanceDateISO(endOfMonth, '2026-04')).toBe('2026-04-30');
    expect(instanceDateISO(endOfMonth, '2026-02')).toBe('2026-02-28');
    expect(instanceDateISO(endOfMonth, '2028-02')).toBe('2028-02-29'); // leap
  });
});

describe('recurringInstanceId', () => {
  it('is deterministic per template and month (idempotent materialization)', () => {
    expect(recurringInstanceId('rc-1', '2026-07')).toBe('rec-rc-1-2026-07');
    expect(recurringInstanceId('rc-1', '2026-07')).toBe(recurringInstanceId('rc-1', '2026-07'));
  });
});

describe('pendingInstances', () => {
  it('returns nothing when already materialized through today', () => {
    expect(pendingInstances(template({ materializedThrough: '2026-07' }), '2026-07')).toEqual([]);
  });

  it("backdated template ('Empezó el' in the past): past months arrive paid, the current one pending", () => {
    const instances = pendingInstances(template(), '2026-05');

    expect(instances.map((instance) => ({ date: instance.dateISO, status: instance.status }))).toEqual([
      { date: '2026-03-15', status: 'paid' },
      { date: '2026-04-15', status: 'paid' },
      { date: '2026-05-15', status: 'pending' },
    ]);
  });

  it('copies the template fields and links each instance back to it', () => {
    const [instance] = pendingInstances(template({ materializedThrough: '2026-06' }), '2026-07');

    expect(instance).toEqual({
      id: 'rec-rc-1-2026-07',
      dateISO: '2026-07-15',
      type: 'expense',
      categoryId: 'vivienda',
      concept: 'Alquiler',
      amountCents: 90000,
      status: 'pending',
      recurringId: 'rc-1',
    });
    // No debt link on the template → no debtId key on the instance at all.
    expect('debtId' in instance).toBe(false);
  });

  it('instances of a debt-linked template inherit the debt link', () => {
    const [instance] = pendingInstances(
      template({ categoryId: 'deuda', debtId: 'db-1', materializedThrough: '2026-06' }),
      '2026-07',
    );
    expect(instance.debtId).toBe('db-1');
  });

  it('stops at endMonthKey when the template ended in the past (all instances paid)', () => {
    const instances = pendingInstances(template({ endMonthKey: '2026-04' }), '2026-07');

    expect(instances.map((instance) => instance.dateISO)).toEqual(['2026-03-15', '2026-04-15']);
    expect(instances.every((instance) => instance.status === 'paid')).toBe(true);
  });

  it('a future endMonthKey does not materialize beyond today', () => {
    const instances = pendingInstances(
      template({ materializedThrough: '2026-06', endMonthKey: '2026-12' }),
      '2026-07',
    );
    expect(instances.map((instance) => instance.dateISO)).toEqual(['2026-07-15']);
  });

  it('crosses year boundaries while catching up', () => {
    const instances = pendingInstances(
      template({ startISO: '2025-11-05', materializedThrough: '2025-11' }),
      '2026-01',
    );
    expect(instances.map((instance) => instance.dateISO)).toEqual(['2025-12-05', '2026-01-05']);
  });
});
