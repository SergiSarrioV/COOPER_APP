import { describe, expect, it } from 'vitest';

import {
  CURRENCIES,
  DEFAULT_CURRENCY,
  currencyFractionDigits,
  isCurrencyCode,
  minorUnitFactor,
  starterCushionTargetCents,
} from './index';

describe('currency catalog', () => {
  it('keeps the agreed order (NOK, EUR, USD first) and the EUR default', () => {
    expect(CURRENCIES.slice(0, 3)).toEqual(['NOK', 'EUR', 'USD']);
    expect(DEFAULT_CURRENCY).toBe('EUR');
  });

  it('recognizes only catalog codes', () => {
    expect(isCurrencyCode('NOK')).toBe(true);
    expect(isCurrencyCode('JPY')).toBe(false);
    expect(isCurrencyCode('eur')).toBe(false);
    expect(isCurrencyCode(42)).toBe(false);
    expect(isCurrencyCode(null)).toBe(false);
  });
});

describe('minor units', () => {
  it('uses 2 decimals except the 0-decimal currencies (COP, CLP)', () => {
    expect(currencyFractionDigits('EUR')).toBe(2);
    expect(currencyFractionDigits('COP')).toBe(0);
    expect(currencyFractionDigits('CLP')).toBe(0);
    expect(minorUnitFactor('EUR')).toBe(100);
    expect(minorUnitFactor('CLP')).toBe(1);
  });
});

describe('starterCushionTargetCents', () => {
  it('keeps the methodology €1,000 and defines a target for every currency', () => {
    expect(starterCushionTargetCents('EUR')).toBe(100000);
    for (const code of CURRENCIES) {
      const target = starterCushionTargetCents(code);
      expect(Number.isInteger(target)).toBe(true);
      expect(target).toBeGreaterThan(0);
    }
  });
});
