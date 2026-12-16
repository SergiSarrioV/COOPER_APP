import { describe, expect, it } from 'vitest';

import { buildQuickAddCatalog, QUICK_ADD_CATALOG_SCHEMA } from './catalog';

const build = () =>
  buildQuickAddCatalog({
    currencyCode: 'EUR',
    minorUnitFactor: 100,
    typeLabel: (type) => `T:${type}`,
    categoryLabel: (id) => `C:${id}`,
  });

describe('buildQuickAddCatalog', () => {
  it('carries schema, currency and minor-unit factor', () => {
    const catalog = build();
    expect(catalog.schema).toBe(QUICK_ADD_CATALOG_SCHEMA);
    expect(catalog.currencyCode).toBe('EUR');
    expect(catalog.minorUnitFactor).toBe(100);
  });

  it('offers expense and income types only (savings stay in-app)', () => {
    expect(build().types).toEqual([
      { id: 'expense', label: 'T:expense' },
      { id: 'income', label: 'T:income' },
    ]);
  });

  it('includes only expense and income categories, each carrying its type', () => {
    const { categories } = build();
    expect(categories.every((c) => c.type === 'expense' || c.type === 'income')).toBe(true);
    // No saving categories leak in.
    expect(categories.some((c) => c.id === 'ahorro')).toBe(false);
    // A known expense category is present with its localized label.
    expect(categories).toContainEqual({ id: 'transporte', type: 'expense', label: 'C:transporte' });
    expect(categories).toContainEqual({ id: 'salario', type: 'income', label: 'C:salario' });
  });
});
