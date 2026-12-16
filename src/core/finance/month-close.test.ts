import { describe, expect, it } from 'vitest';

import {
  closeOf,
  isMonthClosable,
  lastDayOfMonthISO,
  pendingCloseMonthKey,
  type MonthClose,
} from './month-close';
import type { Movement } from './types';

let seq = 0;
function mv(
  partial: Pick<Movement, 'dateISO' | 'type' | 'categoryId' | 'amountCents'> & Partial<Movement>,
): Movement {
  seq += 1;
  return { id: `mv-${seq}`, concept: '', status: 'paid', ...partial };
}

function close(monthKey: string, savedCents = 0): MonthClose {
  return { monthKey, closedAt: '2026-07-01T09:00:00.000Z', savedCents, movementId: null };
}

describe('isMonthClosable', () => {
  it('allows only months strictly before the current one', () => {
    expect(isMonthClosable('2026-06', '2026-07')).toBe(true);
    expect(isMonthClosable('2025-12', '2026-07')).toBe(true);
    expect(isMonthClosable('2026-07', '2026-07')).toBe(false);
    expect(isMonthClosable('2026-08', '2026-07')).toBe(false);
  });

  it('rejects malformed month keys', () => {
    expect(isMonthClosable('2026-6', '2026-07')).toBe(false);
    expect(isMonthClosable('', '2026-07')).toBe(false);
  });
});

describe('closeOf', () => {
  it('finds the close of a month, or null while open', () => {
    const closes = [close('2026-05'), close('2026-06', 5000)];
    expect(closeOf(closes, '2026-06')?.savedCents).toBe(5000);
    expect(closeOf(closes, '2026-07')).toBeNull();
  });
});

describe('pendingCloseMonthKey', () => {
  const june = [mv({ dateISO: '2026-06-15', type: 'expense', categoryId: 'ocio', amountCents: 100 })];

  it('nags about the previous month while it has movements and no close', () => {
    expect(pendingCloseMonthKey([], june, '2026-07')).toBe('2026-06');
  });

  it('stops nagging once the previous month is closed', () => {
    expect(pendingCloseMonthKey([close('2026-06')], june, '2026-07')).toBeNull();
  });

  it('is silent when the previous month has no movements', () => {
    expect(pendingCloseMonthKey([], [], '2026-07')).toBeNull();
    const may = [mv({ dateISO: '2026-05-10', type: 'expense', categoryId: 'ocio', amountCents: 100 })];
    // Older unclosed months never nag — only the previous one does.
    expect(pendingCloseMonthKey([], may, '2026-07')).toBeNull();
  });

  it('crosses the year boundary', () => {
    const december = [
      mv({ dateISO: '2025-12-31', type: 'income', categoryId: 'salario', amountCents: 100 }),
    ];
    expect(pendingCloseMonthKey([], december, '2026-01')).toBe('2025-12');
  });
});

describe('lastDayOfMonthISO', () => {
  it('resolves month lengths, including leap February', () => {
    expect(lastDayOfMonthISO('2026-06')).toBe('2026-06-30');
    expect(lastDayOfMonthISO('2026-07')).toBe('2026-07-31');
    expect(lastDayOfMonthISO('2026-02')).toBe('2026-02-28');
    expect(lastDayOfMonthISO('2028-02')).toBe('2028-02-29');
    expect(lastDayOfMonthISO('2025-12')).toBe('2025-12-31');
  });
});
