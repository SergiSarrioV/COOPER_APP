import { describe, expect, it } from 'vitest';

import type { MonthClose, Movement, RecurringMovement } from '../finance';
import { deriveProfile, INVESTS_WINDOW, PROFILE_MEDIAN_WINDOW } from './derived-profile';

const TODAY_MONTH = '2026-07';

function close(monthKey: string): MonthClose {
  return { monthKey, closedAt: `${monthKey}-28T10:00:00.000Z`, savedCents: 0, movementId: null };
}

let idCounter = 0;

function movement(partial: Partial<Movement> & Pick<Movement, 'dateISO' | 'amountCents'>): Movement {
  idCounter += 1;
  return {
    id: `mv-${idCounter}`,
    type: 'expense',
    categoryId: 'alimentacion',
    concept: '',
    status: 'paid',
    ...partial,
  };
}

function salary(dateISO: string, amountCents: number): Movement {
  return movement({ dateISO, amountCents, type: 'income', categoryId: 'salario' });
}

function template(partial: Partial<RecurringMovement> = {}): RecurringMovement {
  idCounter += 1;
  return {
    id: `rc-${idCounter}`,
    type: 'income',
    categoryId: 'salario',
    concept: 'Nómina',
    amountCents: 200_000,
    startISO: '2026-01-25',
    endMonthKey: null,
    materializedThrough: '2026-06',
    ...partial,
  };
}

describe('deriveProfile — salary from closes', () => {
  it('takes the median of salario income across closed months (odd count)', () => {
    const profile = deriveProfile(
      [close('2026-04'), close('2026-05'), close('2026-06')],
      [salary('2026-04-25', 180_000), salary('2026-05-25', 210_000), salary('2026-06-25', 500_000)],
      [],
      TODAY_MONTH,
    );
    expect(profile.salaryCents).toBe(210_000);
    expect(profile.salarySource).toBe('closes');
    expect(profile.salaryMonthCount).toBe(3);
  });

  it('averages the two middle months on an even count', () => {
    const profile = deriveProfile(
      [close('2026-05'), close('2026-06')],
      [salary('2026-05-25', 200_000), salary('2026-06-25', 210_001)],
      [],
      TODAY_MONTH,
    );
    expect(profile.salaryCents).toBe(205_001);
  });

  it('sums several salario payments inside the same month before the median', () => {
    const profile = deriveProfile(
      [close('2026-06')],
      [salary('2026-06-10', 100_000), salary('2026-06-25', 110_000)],
      [],
      TODAY_MONTH,
    );
    expect(profile.salaryCents).toBe(210_000);
    expect(profile.salaryMonthCount).toBe(1);
  });

  it('ignores months that are not closed, even with salario logged', () => {
    const profile = deriveProfile(
      [close('2026-05')],
      [salary('2026-05-25', 200_000), salary('2026-06-25', 900_000)],
      [],
      TODAY_MONTH,
    );
    expect(profile.salaryCents).toBe(200_000);
  });

  it('skips closed months without salario income instead of counting zeros', () => {
    const profile = deriveProfile(
      [close('2026-04'), close('2026-05'), close('2026-06')],
      [
        salary('2026-05-25', 200_000),
        salary('2026-06-25', 220_000),
        movement({ dateISO: '2026-04-10', amountCents: 5_000 }),
      ],
      [],
      TODAY_MONTH,
    );
    expect(profile.salaryCents).toBe(210_000);
    expect(profile.salaryMonthCount).toBe(2);
  });

  it('only the most recent window of qualifying months feeds the median', () => {
    const closes: MonthClose[] = [];
    const movements: Movement[] = [];
    // 2025-10 … 2026-06: window+3 closed months with rising salaries; the
    // oldest three (100k, 110k, 120k) must fall out of the window.
    const keys = ['2025-10', '2025-11', '2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06'];
    keys.forEach((key, index) => {
      closes.push(close(key));
      movements.push(salary(`${key}-25`, 100_000 + index * 10_000));
    });
    const profile = deriveProfile(closes, movements, [], TODAY_MONTH);
    expect(profile.salaryMonthCount).toBe(PROFILE_MEDIAN_WINDOW);
    // Window = 130k…180k → median = (150k + 160k) / 2.
    expect(profile.salaryCents).toBe(155_000);
  });

  it('other income categories never count as salary', () => {
    const profile = deriveProfile(
      [close('2026-06')],
      [movement({ dateISO: '2026-06-10', amountCents: 300_000, type: 'income', categoryId: 'negocio' })],
      [],
      TODAY_MONTH,
    );
    expect(profile.salaryCents).toBeNull();
    expect(profile.salarySource).toBeNull();
  });
});

describe('deriveProfile — salary cold start from the recurring nómina', () => {
  it('falls back to the sum of active salario templates', () => {
    const profile = deriveProfile(
      [],
      [],
      [template({ amountCents: 180_000 }), template({ amountCents: 40_000 })],
      TODAY_MONTH,
    );
    expect(profile.salaryCents).toBe(220_000);
    expect(profile.salarySource).toBe('recurring');
    expect(profile.salaryMonthCount).toBe(0);
  });

  it('ignores ended templates, future jobs and non-salario templates', () => {
    const profile = deriveProfile(
      [],
      [],
      [
        template({ endMonthKey: '2026-06' }),
        template({ startISO: '2026-08-01' }),
        template({ type: 'expense', categoryId: 'vivienda' }),
      ],
      TODAY_MONTH,
    );
    expect(profile.salaryCents).toBeNull();
    expect(profile.salarySource).toBeNull();
  });

  it('a template ending exactly this month still counts', () => {
    const profile = deriveProfile([], [], [template({ endMonthKey: TODAY_MONTH })], TODAY_MONTH);
    expect(profile.salaryCents).toBe(200_000);
  });

  it('closes win over the template once one carries a salary', () => {
    const profile = deriveProfile(
      [close('2026-06')],
      [salary('2026-06-25', 150_000)],
      [template({ amountCents: 999_999 })],
      TODAY_MONTH,
    );
    expect(profile.salaryCents).toBe(150_000);
    expect(profile.salarySource).toBe('closes');
  });
});

describe('deriveProfile — essential expenses', () => {
  it('sums only essential categories per closed month and takes the median', () => {
    const profile = deriveProfile(
      [close('2026-05'), close('2026-06')],
      [
        movement({ dateISO: '2026-05-05', amountCents: 60_000, categoryId: 'vivienda' }),
        movement({ dateISO: '2026-05-15', amountCents: 20_000, categoryId: 'alimentacion' }),
        // Lifestyle and catch-all spend never inflate the target.
        movement({ dateISO: '2026-05-20', amountCents: 50_000, categoryId: 'ocio' }),
        movement({ dateISO: '2026-05-21', amountCents: 40_000, categoryId: 'otrosGastos' }),
        movement({ dateISO: '2026-06-05', amountCents: 90_000, categoryId: 'vivienda' }),
      ],
      [],
      TODAY_MONTH,
    );
    // Months: 80_000 and 90_000 → even median.
    expect(profile.essentialExpensesCents).toBe(85_000);
    expect(profile.essentialMonthCount).toBe(2);
  });

  it('pending movements count: committed money is spent money', () => {
    const profile = deriveProfile(
      [close('2026-06')],
      [movement({ dateISO: '2026-06-05', amountCents: 70_000, categoryId: 'vivienda', status: 'pending' })],
      [],
      TODAY_MONTH,
    );
    expect(profile.essentialExpensesCents).toBe(70_000);
  });

  it('income and savings never leak into the essential total', () => {
    const profile = deriveProfile(
      [close('2026-06')],
      [
        salary('2026-06-25', 200_000),
        movement({ dateISO: '2026-06-20', amountCents: 30_000, type: 'saving', categoryId: 'ahorro' }),
      ],
      [],
      TODAY_MONTH,
    );
    expect(profile.essentialExpensesCents).toBeNull();
    expect(profile.essentialMonthCount).toBe(0);
  });

  it('has no recurring fallback: without closed essential spend it stays null', () => {
    const profile = deriveProfile(
      [],
      [],
      [template({ type: 'expense', categoryId: 'vivienda', amountCents: 60_000 })],
      TODAY_MONTH,
    );
    expect(profile.essentialExpensesCents).toBeNull();
  });
});

describe('deriveProfile — invests monthly (level 4)', () => {
  function invest(dateISO: string, amountCents = 10_000): Movement {
    return movement({ dateISO, amountCents, type: 'saving', categoryId: 'inversionAhorro' });
  }

  it('one closed month with an Investment contribution measures true', () => {
    const profile = deriveProfile([close('2026-06')], [invest('2026-06-20')], [], TODAY_MONTH);
    expect(profile.investsMonthly).toBe(true);
    expect(profile.investsMonthCount).toBe(1);
  });

  it('needs a contribution in EVERY inspected month, not just any', () => {
    const profile = deriveProfile(
      [close('2026-04'), close('2026-05'), close('2026-06')],
      [
        invest('2026-04-20'),
        invest('2026-05-20'),
        // June closed with activity but no Investment: the streak breaks.
        movement({ dateISO: '2026-06-05', amountCents: 40_000 }),
      ],
      [],
      TODAY_MONTH,
    );
    expect(profile.investsMonthly).toBe(false);
    expect(profile.investsMonthCount).toBe(3);
  });

  it('only the most recent INVESTS_WINDOW active months are inspected', () => {
    const keys = ['2026-02', '2026-03', '2026-04', '2026-05', '2026-06'];
    const profile = deriveProfile(
      keys.map(close),
      [
        // 2026-02 has activity without Investment, but falls out the window.
        movement({ dateISO: '2026-02-05', amountCents: 30_000 }),
        ...keys.slice(1).map((key) => invest(`${key}-20`)),
      ],
      [],
      TODAY_MONTH,
    );
    expect(profile.investsMonthly).toBe(true);
    expect(profile.investsMonthCount).toBe(INVESTS_WINDOW);
  });

  it('closed months without any movement are skipped, not counted against', () => {
    const profile = deriveProfile(
      // May closed empty (almost surely unlogged): June and April decide.
      [close('2026-04'), close('2026-05'), close('2026-06')],
      [invest('2026-04-20'), invest('2026-06-20')],
      [],
      TODAY_MONTH,
    );
    expect(profile.investsMonthly).toBe(true);
    expect(profile.investsMonthCount).toBe(2);
  });

  it('unclosed months never count, even with contributions logged', () => {
    const profile = deriveProfile([], [invest('2026-07-05')], [], TODAY_MONTH);
    expect(profile.investsMonthly).toBeNull();
    expect(profile.investsMonthCount).toBe(0);
  });

  it('other saving categories are not contributions to the future', () => {
    const profile = deriveProfile(
      [close('2026-06')],
      [movement({ dateISO: '2026-06-20', amountCents: 30_000, type: 'saving', categoryId: 'ahorro' })],
      [],
      TODAY_MONTH,
    );
    expect(profile.investsMonthly).toBe(false);
    expect(profile.investsMonthCount).toBe(1);
  });

  it('pending contributions count: committed money is contributed money', () => {
    const profile = deriveProfile(
      [close('2026-06')],
      [movement({ dateISO: '2026-06-20', amountCents: 10_000, type: 'saving', categoryId: 'inversionAhorro', status: 'pending' })],
      [],
      TODAY_MONTH,
    );
    expect(profile.investsMonthly).toBe(true);
  });
});

describe('deriveProfile — no data', () => {
  it('returns all nulls with nothing to measure', () => {
    expect(deriveProfile([], [], [], TODAY_MONTH)).toEqual({
      salaryCents: null,
      salarySource: null,
      salaryMonthCount: 0,
      essentialExpensesCents: null,
      essentialMonthCount: 0,
      investsMonthly: null,
      investsMonthCount: 0,
    });
  });
});
