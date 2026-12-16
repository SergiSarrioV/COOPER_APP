import { describe, expect, it } from 'vitest';

import { parseQuickAddParams } from './quick-add';

describe('parseQuickAddParams', () => {
  it('returns null when no quick-add params are present', () => {
    expect(parseQuickAddParams({})).toBeNull();
    // Empty strings (the tab-bar button clears the prefill) count as absent.
    expect(parseQuickAddParams({ type: '', cat: '', amount: '', concept: '' })).toBeNull();
  });

  it('maps canonical and Spanish type aliases, case-insensitively', () => {
    expect(parseQuickAddParams({ type: 'expense' })?.type).toBe('expense');
    expect(parseQuickAddParams({ type: 'GASTO' })?.type).toBe('expense');
    expect(parseQuickAddParams({ type: 'ingreso' })?.type).toBe('income');
    expect(parseQuickAddParams({ type: 'Income' })?.type).toBe('income');
    expect(parseQuickAddParams({ type: 'ahorro' })?.type).toBe('saving');
  });

  it('drops an unknown type but still returns a (blank-typed) prefill', () => {
    expect(parseQuickAddParams({ type: 'foo' })).toEqual({
      type: null,
      categoryId: null,
      amountText: null,
      concept: null,
    });
  });

  it('keeps a category that matches its type', () => {
    expect(parseQuickAddParams({ type: 'expense', cat: 'alimentacion' })).toMatchObject({
      type: 'expense',
      categoryId: 'alimentacion',
    });
  });

  it('drops a category that does not belong to the given type', () => {
    expect(parseQuickAddParams({ type: 'income', cat: 'alimentacion' })).toMatchObject({
      type: 'income',
      categoryId: null,
    });
  });

  it('infers the type from the category when no type is given', () => {
    expect(parseQuickAddParams({ cat: 'alimentacion' })).toMatchObject({
      type: 'expense',
      categoryId: 'alimentacion',
    });
    expect(parseQuickAddParams({ cat: 'salario' })).toMatchObject({
      type: 'income',
      categoryId: 'salario',
    });
    expect(parseQuickAddParams({ cat: 'ahorro' })).toMatchObject({
      type: 'saving',
      categoryId: 'ahorro',
    });
  });

  it('drops an unknown category and leaves the type unresolved', () => {
    expect(parseQuickAddParams({ cat: 'noexiste' })).toEqual({
      type: null,
      categoryId: null,
      amountText: null,
      concept: null,
    });
  });

  it('passes amount and concept through as trimmed text', () => {
    expect(parseQuickAddParams({ amount: ' 175 ', concept: '  gasolina  ' })).toMatchObject({
      amountText: '175',
      concept: 'gasolina',
    });
  });

  it('takes the first value of a repeated param', () => {
    expect(parseQuickAddParams({ type: ['gasto', 'ingreso'], concept: ['a', 'b'] })).toMatchObject({
      type: 'expense',
      concept: 'a',
    });
  });

  it('builds a full prefill from a realistic link', () => {
    // cooper://registro?add=1&type=gasto&cat=transporte&amount=175&concept=gasolina
    expect(
      parseQuickAddParams({
        type: 'gasto',
        cat: 'transporte',
        amount: '175',
        concept: 'gasolina',
      }),
    ).toEqual({
      type: 'expense',
      categoryId: 'transporte',
      amountText: '175',
      concept: 'gasolina',
    });
  });
});
