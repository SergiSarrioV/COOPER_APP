import { describe, expect, it } from 'vitest';

import {
  autoBudgetPlan,
  autoConfigFor,
  bucketOfCategory,
  mergeBudgets,
  registeredSalaryCents,
  type AutoBudgetConfig,
  type AutoBudgetInput,
} from './auto-budget';
import type { Budget, Movement } from './types';

let seq = 0;
function mv(
  partial: Pick<Movement, 'dateISO' | 'type' | 'categoryId' | 'amountCents'> & Partial<Movement>,
): Movement {
  seq += 1;
  return { id: `mv-${seq}`, concept: '', status: 'paid', ...partial };
}

function budget(monthKey: string, categoryId: string, amountCents: number): Budget {
  return { monthKey, categoryId, amountCents };
}

function plan(partial: Partial<AutoBudgetInput>) {
  return autoBudgetPlan({
    movements: [],
    budgets: [],
    monthKey: '2026-07',
    autoCategoryIds: [],
    fallbackSalaryCents: null,
    ...partial,
  });
}

/** Planned amount for one category, or null when the plan has no row. */
function amountOf(result: ReturnType<typeof autoBudgetPlan>, categoryId: string): number | null {
  return result.budgets.find((row) => row.categoryId === categoryId)?.amountCents ?? null;
}

// July salary of 30_000.00 → needs bucket 15_000.00, wants bucket 9_000.00.
const salaryJuly = mv({
  dateISO: '2026-07-01',
  type: 'income',
  categoryId: 'salario',
  amountCents: 3_000_000,
});

describe('bucketOfCategory', () => {
  it('maps essentials to needs and the rest of the expenses to wants', () => {
    expect(bucketOfCategory('vivienda')).toBe('needs');
    expect(bucketOfCategory('alimentacion')).toBe('needs');
    expect(bucketOfCategory('salud')).toBe('needs');
    // Debt quotas are needs: minimum payments keep arriving no matter what.
    expect(bucketOfCategory('deuda')).toBe('needs');
    expect(bucketOfCategory('ocio')).toBe('wants');
    expect(bucketOfCategory('otrosGastos')).toBe('wants');
  });

  it('is null for non-expense and unknown categories', () => {
    expect(bucketOfCategory('salario')).toBeNull();
    expect(bucketOfCategory('ahorro')).toBeNull();
    expect(bucketOfCategory('nope')).toBeNull();
  });
});

describe('autoConfigFor', () => {
  const configs: AutoBudgetConfig[] = [
    { monthKey: '2026-06', categoryIds: ['ocio', 'salud'] },
    { monthKey: '2026-07', categoryIds: ['alimentacion', 'transporte', 'ocio'] },
  ];

  it('returns the month’s own entry when it exists', () => {
    expect(autoConfigFor(configs, '2026-06')?.categoryIds).toEqual(['ocio', 'salud']);
    expect(autoConfigFor(configs, '2026-07')?.categoryIds).toEqual([
      'alimentacion',
      'transporte',
      'ocio',
    ]);
  });

  it('inherits the latest earlier entry for months without their own', () => {
    expect(autoConfigFor(configs, '2026-08')?.monthKey).toBe('2026-07');
  });

  it('never leaks a later entry backwards', () => {
    expect(autoConfigFor(configs, '2026-05')).toBeNull();
  });

  it('honors an explicit empty selection as "automation off"', () => {
    const withOff = [...configs, { monthKey: '2026-08', categoryIds: [] }];
    expect(autoConfigFor(withOff, '2026-09')?.categoryIds).toEqual([]);
  });
});

describe('registeredSalaryCents', () => {
  it('sums only salario income of the month, pending included', () => {
    const movements = [
      salaryJuly,
      mv({
        dateISO: '2026-07-20',
        type: 'income',
        categoryId: 'salario',
        amountCents: 50_000,
        status: 'pending',
      }),
      mv({ dateISO: '2026-07-03', type: 'income', categoryId: 'negocio', amountCents: 99_999 }),
      mv({ dateISO: '2026-06-01', type: 'income', categoryId: 'salario', amountCents: 77_777 }),
    ];
    expect(registeredSalaryCents(movements, '2026-07')).toBe(3_050_000);
  });
});

describe('autoBudgetPlan — salary resolution', () => {
  it('uses the month’s registered nómina when there is one', () => {
    const result = plan({
      movements: [salaryJuly],
      autoCategoryIds: ['ocio'],
      fallbackSalaryCents: 2_000_000,
    });
    expect(result.salaryCents).toBe(3_000_000);
    expect(result.salaryOrigin).toBe('registered');
  });

  it('falls back to the stable salary until the nómina arrives', () => {
    const result = plan({ autoCategoryIds: ['ocio'], fallbackSalaryCents: 2_000_000 });
    expect(result.salaryCents).toBe(2_000_000);
    expect(result.salaryOrigin).toBe('fallback');
    expect(amountOf(result, 'ocio')).toBe(600_000); // 30 % of 20_000.00
  });

  it('plans nothing when no salary is known either way', () => {
    const result = plan({ autoCategoryIds: ['ocio', 'alimentacion'] });
    expect(result.salaryCents).toBeNull();
    expect(result.salaryOrigin).toBeNull();
    expect(result.budgets).toEqual([]);
    // Still reports what it WOULD manage, so the UI can explain itself.
    expect(result.managedCategoryIds).toEqual(['ocio', 'alimentacion']);
  });
});

describe('autoBudgetPlan — splitting a bucket', () => {
  it('splits equally when no category has history', () => {
    const result = plan({
      movements: [salaryJuly],
      autoCategoryIds: ['alimentacion', 'transporte'],
    });
    // Needs bucket 15_000.00 split two ways.
    expect(amountOf(result, 'alimentacion')).toBe(750_000);
    expect(amountOf(result, 'transporte')).toBe(750_000);
  });

  it('weights by the spend of the three previous months', () => {
    const history = [
      mv({ dateISO: '2026-06-10', type: 'expense', categoryId: 'alimentacion', amountCents: 600_000 }),
      mv({ dateISO: '2026-05-10', type: 'expense', categoryId: 'transporte', amountCents: 100_000 }),
      mv({ dateISO: '2026-04-10', type: 'expense', categoryId: 'transporte', amountCents: 100_000 }),
    ];
    const result = plan({
      movements: [salaryJuly, ...history],
      autoCategoryIds: ['alimentacion', 'transporte'],
    });
    // Weights 600_000 vs 200_000 → 75 % / 25 % of the 15_000.00 bucket.
    expect(amountOf(result, 'alimentacion')).toBe(1_125_000);
    expect(amountOf(result, 'transporte')).toBe(375_000);
  });

  it('ignores spend outside the three-month window and in the month itself', () => {
    const noise = [
      // Too old (window is April–June for a July plan).
      mv({ dateISO: '2026-03-10', type: 'expense', categoryId: 'transporte', amountCents: 900_000 }),
      // The plan month itself never weighs — budgets must not chase the
      // spending they are supposed to bound.
      mv({ dateISO: '2026-07-02', type: 'expense', categoryId: 'transporte', amountCents: 900_000 }),
      mv({ dateISO: '2026-06-10', type: 'expense', categoryId: 'alimentacion', amountCents: 300_000 }),
      mv({ dateISO: '2026-06-12', type: 'expense', categoryId: 'transporte', amountCents: 100_000 }),
    ];
    const result = plan({
      movements: [salaryJuly, ...noise],
      autoCategoryIds: ['alimentacion', 'transporte'],
    });
    // Weights 300_000 vs 100_000 → 75 % / 25 %.
    expect(amountOf(result, 'alimentacion')).toBe(1_125_000);
    expect(amountOf(result, 'transporte')).toBe(375_000);
  });

  it('reserves the equal share for categories without history', () => {
    const history = [
      mv({ dateISO: '2026-06-10', type: 'expense', categoryId: 'alimentacion', amountCents: 400_000 }),
      mv({ dateISO: '2026-06-11', type: 'expense', categoryId: 'transporte', amountCents: 200_000 }),
    ];
    const result = plan({
      movements: [salaryJuly, ...history],
      autoCategoryIds: ['alimentacion', 'transporte', 'salud'],
    });
    // Salud has no signal → reserves 15_000.00 / 3 = 5_000.00; the remaining
    // 10_000.00 splits 2:1 between the categories with history.
    expect(amountOf(result, 'salud')).toBe(500_000);
    expect(amountOf(result, 'alimentacion')).toBe(666_667);
    expect(amountOf(result, 'transporte')).toBe(333_333);
  });

  it('keeps buckets independent: needs and wants each split their own share', () => {
    const result = plan({
      movements: [salaryJuly],
      autoCategoryIds: ['alimentacion', 'ocio'],
    });
    expect(amountOf(result, 'alimentacion')).toBe(1_500_000); // whole 50 %
    expect(amountOf(result, 'ocio')).toBe(900_000); // whole 30 %
  });

  it('sums exactly to the bucket even when the split has remainders', () => {
    const result = plan({
      movements: [
        mv({ dateISO: '2026-07-01', type: 'income', categoryId: 'salario', amountCents: 1_000_1 }),
      ],
      autoCategoryIds: ['alimentacion', 'transporte', 'salud'],
    });
    const needsTotal = result.budgets.reduce((total, row) => total + row.amountCents, 0);
    expect(needsTotal).toBe(Math.round(1_000_1 * 0.5));
  });
});

describe('autoBudgetPlan — manual budgets', () => {
  it('deducts manual rows of the same bucket before splitting', () => {
    const result = plan({
      movements: [salaryJuly],
      budgets: [budget('2026-07', 'vivienda', 900_000)],
      autoCategoryIds: ['alimentacion', 'transporte'],
    });
    // Needs bucket 15_000.00 − 9_000.00 manual housing = 6_000.00 left.
    expect(amountOf(result, 'alimentacion')).toBe(300_000);
    expect(amountOf(result, 'transporte')).toBe(300_000);
  });

  it('never lets another bucket’s manual rows shrink this one', () => {
    const result = plan({
      movements: [salaryJuly],
      budgets: [budget('2026-07', 'ocio', 900_000)],
      autoCategoryIds: ['alimentacion'],
    });
    expect(amountOf(result, 'alimentacion')).toBe(1_500_000);
  });

  it('a stored row takes its category out of the plan (manual wins)', () => {
    const result = plan({
      movements: [salaryJuly],
      budgets: [budget('2026-07', 'alimentacion', 123_456)],
      autoCategoryIds: ['alimentacion', 'transporte'],
    });
    expect(result.managedCategoryIds).toEqual(['transporte']);
    expect(amountOf(result, 'alimentacion')).toBeNull();
    // ...but its amount still commits part of the bucket.
    expect(amountOf(result, 'transporte')).toBe(1_500_000 - 123_456);
  });

  it('only a PAST month’s rows never interfere', () => {
    const result = plan({
      movements: [salaryJuly],
      budgets: [budget('2026-06', 'alimentacion', 999_999)],
      autoCategoryIds: ['alimentacion'],
    });
    expect(amountOf(result, 'alimentacion')).toBe(1_500_000);
  });

  it('flags a bucket exhausted by manual rows instead of planning zeros', () => {
    const result = plan({
      movements: [salaryJuly],
      budgets: [budget('2026-07', 'vivienda', 1_500_000)],
      autoCategoryIds: ['alimentacion', 'ocio'],
    });
    expect(amountOf(result, 'alimentacion')).toBeNull();
    expect(result.exhaustedBuckets).toEqual(['needs']);
    // Wants is untouched: ocio still gets its 30 %.
    expect(amountOf(result, 'ocio')).toBe(900_000);
  });
});

describe('autoBudgetPlan — filter hygiene', () => {
  it('drops unknown and non-expense ids and deduplicates', () => {
    const result = plan({
      movements: [salaryJuly],
      autoCategoryIds: ['ocio', 'ocio', 'salario', 'ahorro', 'nope'],
    });
    expect(result.managedCategoryIds).toEqual(['ocio']);
    expect(amountOf(result, 'ocio')).toBe(900_000);
  });
});

describe('mergeBudgets', () => {
  it('keeps stored rows and appends the plan’s', () => {
    const stored = [budget('2026-07', 'vivienda', 900_000), budget('2026-06', 'ocio', 100_000)];
    const result = plan({
      movements: [salaryJuly],
      budgets: stored,
      autoCategoryIds: ['alimentacion'],
    });
    const merged = mergeBudgets(stored, result);
    expect(merged).toHaveLength(3);
    expect(merged.filter((row) => row.monthKey === '2026-07')).toHaveLength(2);
  });
});
