import { describe, expect, it } from 'vitest';

import {
  convertMinor,
  convertWithPairRate,
  dailyChange,
  latestDay,
  pairRate,
  parseFxAmountToMinor,
  rateOf,
  secondarySubtitleMinor,
  type FxDay,
  type FxSeries,
} from './fx-engine';

// Real ECB figures from 2026-07-09 (Frankfurter), so the tests double as a
// sanity check against the manual calculation in the sprint's close criteria.
const DAY: FxDay = {
  dateISO: '2026-07-09',
  rates: { NOK: 11.1305, USD: 1.1435, GBP: 0.85363, JPY: 170.42 },
};

function series(...days: FxDay[]): FxSeries {
  return { base: 'EUR', days };
}

describe('rateOf / pairRate', () => {
  it('EUR is always 1 and listed currencies read from the table', () => {
    expect(rateOf(DAY, 'EUR')).toBe(1);
    expect(rateOf(DAY, 'NOK')).toBe(11.1305);
  });

  it('missing or invalid rates are null, and poison any pair using them', () => {
    expect(rateOf(DAY, 'SEK')).toBeNull();
    expect(pairRate(DAY, 'SEK', 'NOK')).toBeNull();
    expect(pairRate(DAY, 'NOK', 'SEK')).toBeNull();
    expect(rateOf({ dateISO: '2026-07-09', rates: { NOK: -1 } }, 'NOK')).toBeNull();
  });

  it('crosses non-EUR pairs through EUR', () => {
    // NOK→USD = rate(EUR→USD) / rate(EUR→NOK).
    expect(pairRate(DAY, 'NOK', 'USD')).toBeCloseTo(1.1435 / 11.1305, 12);
  });
});

describe('convertMinor', () => {
  it('converts EUR→NOK matching the hand calculation with the shown rate', () => {
    // 100 € = 10000 cents → 10000 × 11.1305 = 111305 øre = 1113.05 kr.
    expect(convertMinor(100_00, 'EUR', 'NOK', DAY)).toBe(111305);
  });

  it('round-trips back within the single-rounding tolerance', () => {
    // 1113.05 kr → EUR at the inverse rate lands back on 100.00 €.
    expect(convertMinor(111305, 'NOK', 'EUR', DAY)).toBe(100_00);
  });

  it('re-scales minor units for 0-decimal currencies (JPY)', () => {
    // 100 € → 17042 whole yen (not 1704200): factor 10^(0−2).
    expect(convertMinor(100_00, 'EUR', 'JPY', DAY)).toBe(17042);
    // And back: 17042 ¥ → cents with factor 10^(2−0).
    expect(convertMinor(17042, 'JPY', 'EUR', DAY)).toBe(100_00);
  });

  it('rounds exactly once, at the end', () => {
    // 1 cent → 0.111305 øre... scaled: 1 × 11.1305 = 11.1305 → 11, not
    // round(round-intermediate) artifacts.
    expect(convertMinor(1, 'EUR', 'NOK', DAY)).toBe(11);
    // Manual-rate path shares the arithmetic.
    expect(convertWithPairRate(1, 11.1305, 'EUR', 'NOK')).toBe(11);
  });

  it('is null when the day lacks a side of the pair', () => {
    expect(convertMinor(100_00, 'EUR', 'SEK', DAY)).toBeNull();
  });
});

describe('dailyChange', () => {
  const previous: FxDay = { dateISO: '2026-07-08', rates: { NOK: 11.0862, USD: 1.1435 } };

  it('reports the pair change between the two latest days quoting both sides', () => {
    const change = dailyChange(series(previous, DAY), 'EUR', 'NOK');
    // 11.1305 / 11.0862 − 1 = +0.3996 %.
    expect(change?.direction).toBe('up');
    expect(change?.percent).toBeCloseTo(0.39959, 4);
    // The inverse pair moves the other way.
    expect(dailyChange(series(previous, DAY), 'NOK', 'EUR')?.direction).toBe('down');
  });

  it('skips days that do not quote the pair', () => {
    const gap: FxDay = { dateISO: '2026-07-08', rates: { USD: 1.14 } };
    const older: FxDay = { dateISO: '2026-07-07', rates: { NOK: 11.0 } };
    const change = dailyChange(series(older, gap, DAY), 'EUR', 'NOK');
    expect(change?.percent).toBeCloseTo((11.1305 / 11.0 - 1) * 100, 6);
  });

  it('is flat for identical rates and null with fewer than two days', () => {
    expect(dailyChange(series(DAY, { ...DAY, dateISO: '2026-07-10' }), 'EUR', 'NOK')?.direction).toBe(
      'flat',
    );
    expect(dailyChange(series(DAY), 'EUR', 'NOK')).toBeNull();
  });
});

describe('latestDay', () => {
  it('returns the last day of the ascending series, or null when empty', () => {
    expect(latestDay(series({ dateISO: '2026-07-08', rates: {} }, DAY))?.dateISO).toBe('2026-07-09');
    expect(latestDay(series())).toBeNull();
  });
});

describe('secondarySubtitleMinor', () => {
  it('converts the hero amount when base and target are distinct ECB currencies', () => {
    // 100 € restantes → ≈ 1113.05 kr, same arithmetic as the converter.
    expect(secondarySubtitleMinor(100_00, 'EUR', 'NOK', DAY)).toBe(111305);
    // Negative remaining keeps its sign — an over-spent month reads honestly.
    expect(secondarySubtitleMinor(-100_00, 'EUR', 'NOK', DAY)).toBe(-111305);
  });

  it('hides the subtitle (null) in every no-show case', () => {
    // No cached day yet (fresh install, offline).
    expect(secondarySubtitleMinor(100_00, 'EUR', 'NOK', null)).toBeNull();
    // Secondary equal to the base is a tautology.
    expect(secondarySubtitleMinor(100_00, 'NOK', 'NOK', DAY)).toBeNull();
    // App currencies outside the ECB table have no reference rate.
    expect(secondarySubtitleMinor(100_00, 'PEN', 'NOK', DAY)).toBeNull();
    expect(secondarySubtitleMinor(100_00, 'CLP', 'EUR', DAY)).toBeNull();
    // The cached day may lack the target currency.
    expect(secondarySubtitleMinor(100_00, 'EUR', 'SEK', DAY)).toBeNull();
  });
});

describe('parseFxAmountToMinor', () => {
  it('parses plain and decimal amounts with either separator', () => {
    expect(parseFxAmountToMinor('250', 'NOK')).toBe(250_00);
    expect(parseFxAmountToMinor('12,5', 'EUR')).toBe(12_50);
    expect(parseFxAmountToMinor('12.50', 'EUR')).toBe(12_50);
    expect(parseFxAmountToMinor('12,', 'EUR')).toBe(12_00);
  });

  it('respects 0-decimal currencies', () => {
    expect(parseFxAmountToMinor('1500', 'JPY')).toBe(1500);
    expect(parseFxAmountToMinor('12,5', 'JPY')).toBeNull();
  });

  it('rejects empty, negative, grouped or malformed input', () => {
    expect(parseFxAmountToMinor('', 'EUR')).toBeNull();
    expect(parseFxAmountToMinor('-5', 'EUR')).toBeNull();
    expect(parseFxAmountToMinor('1.234,56', 'EUR')).toBeNull();
    expect(parseFxAmountToMinor('1,234', 'EUR')).toBeNull();
    expect(parseFxAmountToMinor('abc', 'EUR')).toBeNull();
  });
});
