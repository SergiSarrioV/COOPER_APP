import { describe, expect, it } from 'vitest';

import { resolveSalary } from './resolve-salary';
import type { Movement } from '../finance';

let seq = 0;
function mv(
  partial: Pick<Movement, 'dateISO' | 'type' | 'categoryId' | 'amountCents'> & Partial<Movement>,
): Movement {
  seq += 1;
  return { id: `mv-${seq}`, concept: '', status: 'paid', ...partial };
}

const NO_PROFILE = { salaryCents: null, salarySource: null } as const;

// The screenshot scenario: a hand-logged July nómina, nothing else.
const julyNomina = mv({
  dateISO: '2026-07-13',
  type: 'income',
  categoryId: 'salario',
  amountCents: 2_000_000,
});

describe('resolveSalary', () => {
  it('a typed salary always wins, with no origin (it is the user’s own)', () => {
    const resolved = resolveSalary(
      2_500_000,
      { salaryCents: 2_800_000, salarySource: 'closes' },
      [julyNomina],
      '2026-07',
    );
    expect(resolved).toEqual({ salaryCents: 2_500_000, origin: null });
  });

  it('the measured profile beats the month’s registered nómina (median over noise)', () => {
    const resolved = resolveSalary(
      null,
      { salaryCents: 2_800_000, salarySource: 'closes' },
      [julyNomina],
      '2026-07',
    );
    expect(resolved).toEqual({ salaryCents: 2_800_000, origin: 'closes' });
    // A recurring-template profile carries its own origin through.
    expect(
      resolveSalary(null, { salaryCents: 2_800_000, salarySource: 'recurring' }, [], '2026-07')
        .origin,
    ).toBe('recurring');
  });

  it('falls back to the month’s registered nómina when nothing else exists', () => {
    const resolved = resolveSalary(null, NO_PROFILE, [julyNomina], '2026-07');
    expect(resolved).toEqual({ salaryCents: 2_000_000, origin: 'registered' });
  });

  it('the registered fallback reads only the asked month', () => {
    expect(resolveSalary(null, NO_PROFILE, [julyNomina], '2026-06')).toEqual({
      salaryCents: null,
      origin: null,
    });
  });

  it('resolves to nothing when no source has signal', () => {
    expect(resolveSalary(null, NO_PROFILE, [], '2026-07')).toEqual({
      salaryCents: null,
      origin: null,
    });
    // A non-positive typed value is treated as absent, defensively.
    expect(resolveSalary(0, NO_PROFILE, [], '2026-07').salaryCents).toBeNull();
  });
});
