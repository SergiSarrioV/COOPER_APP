import { describe, expect, it } from 'vitest';

import { parseQuickAddQueue, queueItemToMovement, type QuickAddQueueItem } from './queue';

const validItem: QuickAddQueueItem = {
  id: 'A1B2',
  type: 'expense',
  categoryId: 'transporte',
  concept: 'gasolina',
  amountCents: 17500,
  dateISO: '2026-08-15',
  status: 'paid',
};

function envelope(items: unknown): string {
  return JSON.stringify({ schema: 1, items });
}

describe('parseQuickAddQueue', () => {
  it('returns [] for empty, null, or non-JSON input', () => {
    expect(parseQuickAddQueue(null)).toEqual([]);
    expect(parseQuickAddQueue(undefined)).toEqual([]);
    expect(parseQuickAddQueue('')).toEqual([]);
    expect(parseQuickAddQueue('{not json')).toEqual([]);
  });

  it('parses a valid envelope', () => {
    expect(parseQuickAddQueue(envelope([validItem]))).toEqual([validItem]);
  });

  it('drops entries with an unknown schema', () => {
    expect(parseQuickAddQueue(JSON.stringify({ schema: 2, items: [validItem] }))).toEqual([]);
  });

  it('tolerates a bare array (defensive)', () => {
    expect(parseQuickAddQueue(JSON.stringify([validItem]))).toEqual([validItem]);
  });

  it('drops corrupt items but keeps the valid ones', () => {
    const items = [
      validItem,
      { ...validItem, id: '' }, // empty id
      { ...validItem, type: 'foo' }, // unknown type
      { ...validItem, categoryId: 'salario' }, // category of another type
      { ...validItem, categoryId: 'noexiste' }, // unknown category
      { ...validItem, amountCents: 0 }, // non-positive
      { ...validItem, amountCents: 12.5 }, // non-integer
      { ...validItem, dateISO: '15/08/2026' }, // wrong date shape
      { ...validItem, status: 'later' }, // unknown status
      42, // not an object
    ];
    expect(parseQuickAddQueue(envelope(items))).toEqual([validItem]);
  });

  it('accepts income and pending too', () => {
    const income: QuickAddQueueItem = {
      ...validItem,
      id: 'C3',
      type: 'income',
      categoryId: 'salario',
      status: 'pending',
    };
    expect(parseQuickAddQueue(envelope([income]))).toEqual([income]);
  });
});

describe('queueItemToMovement', () => {
  it('derives a stable qa- id so re-imports replace, not duplicate', () => {
    const movement = queueItemToMovement(validItem);
    expect(movement.id).toBe('qa-A1B2');
    // Same item twice → same id (saveMovement is by-id idempotent).
    expect(queueItemToMovement(validItem).id).toBe('qa-A1B2');
  });

  it('carries the fields through unchanged', () => {
    expect(queueItemToMovement(validItem)).toEqual({
      id: 'qa-A1B2',
      dateISO: '2026-08-15',
      type: 'expense',
      categoryId: 'transporte',
      concept: 'gasolina',
      amountCents: 17500,
      status: 'paid',
    });
  });
});
