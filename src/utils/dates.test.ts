import { describe, expect, it } from 'vitest';

import {
  clampDayToMonth,
  dateInputExample,
  formatISODate,
  maskDateInput,
  parseDateInput,
} from './dates';

describe('maskDateInput', () => {
  it('groups a full digit run as ##/##/####', () => {
    expect(maskDateInput('06122026')).toBe('06/12/2026');
    expect(maskDateInput('31122026')).toBe('31/12/2026');
  });

  it('inserts separators progressively while typing', () => {
    expect(maskDateInput('0')).toBe('0');
    expect(maskDateInput('06')).toBe('06');
    expect(maskDateInput('061')).toBe('06/1');
    expect(maskDateInput('0612')).toBe('06/12');
    expect(maskDateInput('06122')).toBe('06/12/2');
  });

  it('lets a typed separator close a short group, padding it', () => {
    expect(maskDateInput('6/')).toBe('06/');
    expect(maskDateInput('6/1/')).toBe('06/01/');
    expect(maskDateInput('6/1/2026')).toBe('06/01/2026');
  });

  it('accepts dots and hyphens as separators', () => {
    expect(maskDateInput('31.12.26')).toBe('31/12/26');
    expect(maskDateInput('31-12-2026')).toBe('31/12/2026');
  });

  it('supports deleting through separators without re-inserting them', () => {
    // Backspace over "06/12" leaves "06/1"; over "06/" leaves "06".
    expect(maskDateInput('06/1')).toBe('06/1');
    expect(maskDateInput('06')).toBe('06');
  });

  it('ignores repeated separators and non-digit noise', () => {
    expect(maskDateInput('06//')).toBe('06/');
    expect(maskDateInput('/')).toBe('');
    expect(maskDateInput('a6b12c2026')).toBe('61/22/026');
    expect(maskDateInput('06/12/2026x')).toBe('06/12/2026');
  });

  it('caps the year at four digits', () => {
    expect(maskDateInput('061220269')).toBe('06/12/2026');
  });

  it('normalizes locale prefills (no leading zeros) into the mask shape', () => {
    expect(maskDateInput('12/7/2026')).toBe('12/07/2026');
    expect(maskDateInput('7/12/2026')).toBe('07/12/2026');
  });

  it('produces text that parseDateInput accepts', () => {
    expect(parseDateInput(maskDateInput('06122026'))).toBe('2026-12-06');
    expect(parseDateInput(maskDateInput('06/12/26'))).toBe('2026-12-06');
  });
});

describe('formatISODate', () => {
  it('renders as DD/MM/YYYY regardless of language', () => {
    expect(formatISODate('2026-07-08')).toBe('8/7/2026');
    expect(formatISODate('2026-12-31')).toBe('31/12/2026');
  });
});

describe('parseDateInput', () => {
  it('reads day/month/year order, never month-first', () => {
    // A day ≤ 12 must not flip: 07 is the day, 08 the month.
    expect(parseDateInput('07/08/2026')).toBe('2026-08-07');
    expect(parseDateInput('31/12/2026')).toBe('2026-12-31');
  });

  it('expands two-digit years and accepts dots/hyphens/ISO', () => {
    expect(parseDateInput('06/12/26')).toBe('2026-12-06');
    expect(parseDateInput('31.12.2026')).toBe('2026-12-31');
    expect(parseDateInput('31-12-2026')).toBe('2026-12-31');
    expect(parseDateInput('2026-12-31')).toBe('2026-12-31');
  });

  it('rejects impossible calendar dates', () => {
    expect(parseDateInput('31/02/2026')).toBeNull();
    expect(parseDateInput('not a date')).toBeNull();
  });

  it('round-trips with formatISODate', () => {
    expect(parseDateInput(formatISODate('2026-07-08'))).toBe('2026-07-08');
  });
});

describe('dateInputExample', () => {
  it('shows the day/month/year shape the field expects', () => {
    expect(dateInputExample()).toBe('31/12/2026');
    expect(parseDateInput(dateInputExample())).toBe('2026-12-31');
  });
});

describe('clampDayToMonth', () => {
  it('keeps a day the month can hold', () => {
    expect(clampDayToMonth('2026-07', 12)).toBe('2026-07-12');
  });

  it('clamps past the last day of the month', () => {
    expect(clampDayToMonth('2026-02', 31)).toBe('2026-02-28');
    expect(clampDayToMonth('2028-02', 30)).toBe('2028-02-29');
    expect(clampDayToMonth('2026-06', 31)).toBe('2026-06-30');
  });

  it('pads single-digit days', () => {
    expect(clampDayToMonth('2026-07', 5)).toBe('2026-07-05');
  });
});
