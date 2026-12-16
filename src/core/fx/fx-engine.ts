/**
 * FX engine — offline-first currency conversion on the ECB daily reference
 * rates (EUR-based table, one value per currency per banking day).
 *
 * Money is integer MINOR units end to end and every conversion rounds
 * exactly ONCE, at the end. Pairs without EUR cross through EUR:
 * rate(A→B) = rate(EUR→B) / rate(EUR→A).
 *
 * Pure TypeScript: no react, react-native, or expo imports. The data layer
 * owns fetching/caching; this module only computes.
 */

/**
 * The ECB reference list as served by Frankfurter (2026: 30 currencies —
 * BGN left the table when Bulgaria adopted the euro). Curated order: the
 * pairs Sergi uses daily first (EUR/NOK), then majors, then alphabetical.
 */
export const FX_CURRENCIES = [
  'EUR',
  'NOK',
  'USD',
  'GBP',
  'SEK',
  'DKK',
  'CHF',
  'AUD',
  'BRL',
  'CAD',
  'CNY',
  'CZK',
  'HKD',
  'HUF',
  'IDR',
  'ILS',
  'INR',
  'ISK',
  'JPY',
  'KRW',
  'MXN',
  'MYR',
  'NZD',
  'PHP',
  'PLN',
  'RON',
  'SGD',
  'THB',
  'TRY',
  'ZAR',
] as const;

export type FxCurrency = (typeof FX_CURRENCIES)[number];

export function isFxCurrency(value: unknown): value is FxCurrency {
  return typeof value === 'string' && (FX_CURRENCIES as readonly string[]).includes(value);
}

/** ISO-4217 zero-decimal currencies in the ECB table; the rest use 2. */
const ZERO_DECIMAL: ReadonlySet<FxCurrency> = new Set(['ISK', 'JPY', 'KRW'] as const);

export function fxFractionDigits(currency: FxCurrency): number {
  return ZERO_DECIMAL.has(currency) ? 0 : 2;
}

/** 10^fractionDigits — minor units per whole unit. */
export function fxMinorUnitFactor(currency: FxCurrency): number {
  return 10 ** fxFractionDigits(currency);
}

/** One ECB banking day: units of each currency per 1 EUR (EUR implied 1). */
export interface FxDay {
  /** ISO `YYYY-MM-DD` of the ECB publication. */
  dateISO: string;
  rates: Partial<Record<FxCurrency, number>>;
}

/** Cached rate history, days sorted ascending by date. */
export interface FxSeries {
  base: 'EUR';
  days: FxDay[];
}

/** Latest published day of the series, or null when empty. */
export function latestDay(series: FxSeries): FxDay | null {
  return series.days.length > 0 ? series.days[series.days.length - 1] : null;
}

/** EUR→currency rate of one day; null when absent or not a positive number. */
export function rateOf(day: FxDay, currency: FxCurrency): number | null {
  if (currency === 'EUR') {
    return 1;
  }
  const rate = day.rates[currency];
  return typeof rate === 'number' && Number.isFinite(rate) && rate > 0 ? rate : null;
}

/** Units of `to` per 1 unit of `from` (crossing through EUR), or null. */
export function pairRate(day: FxDay, from: FxCurrency, to: FxCurrency): number | null {
  const rateFrom = rateOf(day, from);
  const rateTo = rateOf(day, to);
  if (rateFrom == null || rateTo == null) {
    return null;
  }
  return rateTo / rateFrom;
}

/**
 * Converts integer minor units of `from` into integer minor units of `to`
 * at the given pair rate. The 10^(digits difference) factor re-scales
 * between minor-unit systems (e.g. EUR cents → JPY whole yen); the single
 * `Math.round` is the only rounding in the whole pipeline. Also the path
 * for MANUAL rates, so both flows share the exact same arithmetic.
 */
export function convertWithPairRate(
  amountMinor: number,
  rate: number,
  from: FxCurrency,
  to: FxCurrency,
): number {
  return Math.round(
    amountMinor * rate * 10 ** (fxFractionDigits(to) - fxFractionDigits(from)),
  );
}

/** Converts using one ECB day; null when the day lacks either currency. */
export function convertMinor(
  amountMinor: number,
  from: FxCurrency,
  to: FxCurrency,
  day: FxDay,
): number | null {
  const rate = pairRate(day, from, to);
  return rate == null ? null : convertWithPairRate(amountMinor, rate, from, to);
}

/**
 * Converted minor units for the Dashboard's informational secondary-currency
 * subtitle — display-only, nothing converted is ever stored. Null hides the
 * subtitle: no cached ECB day, same currency on both sides, or a base
 * currency outside the ECB table (PEN/ARS/COP/CLP have no reference rate).
 * All app currencies present in the ECB table are 2-decimal in both domain
 * tables, so the base's minor units line up with `convertMinor`'s.
 */
export function secondarySubtitleMinor(
  amountMinor: number,
  base: string,
  to: FxCurrency,
  day: FxDay | null,
): number | null {
  if (day == null || !isFxCurrency(base) || base === to) {
    return null;
  }
  return convertMinor(amountMinor, base, to, day);
}

export type FxChangeDirection = 'up' | 'down' | 'flat';

export interface FxDailyChange {
  /** Percent change of the pair rate vs the previous published day. */
  percent: number;
  direction: FxChangeDirection;
}

/**
 * Change of the `from`→`to` rate between the two most recent days that
 * quote both currencies. Null when fewer than two such days exist.
 */
export function dailyChange(
  series: FxSeries,
  from: FxCurrency,
  to: FxCurrency,
): FxDailyChange | null {
  let latest: number | null = null;
  for (let i = series.days.length - 1; i >= 0; i -= 1) {
    const rate = pairRate(series.days[i], from, to);
    if (rate == null) {
      continue;
    }
    if (latest == null) {
      latest = rate;
    } else {
      const percent = (latest / rate - 1) * 100;
      // Flat below the display resolution (one decimal): a "▼ 0.0 %" would
      // contradict itself.
      return {
        percent,
        direction: Math.abs(percent) < 0.05 ? 'flat' : percent > 0 ? 'up' : 'down',
      };
    }
  }
  return null;
}

/**
 * Parses converter input into integer minor units. The field uses the
 * decimal keypad, so the grammar is digits plus at most one `.`/`,` decimal
 * separator with up to the currency's fraction digits (none for 0-decimal
 * currencies). Empty/invalid → null.
 */
export function parseFxAmountToMinor(input: string, currency: FxCurrency): number | null {
  const digits = fxFractionDigits(currency);
  const match = input.trim().match(/^(\d+)(?:[.,](\d*))?$/);
  if (match == null) {
    return null;
  }
  const [, whole, fraction = ''] = match;
  if (fraction.length > digits) {
    return null;
  }
  const minor =
    Number(whole) * 10 ** digits + (fraction === '' ? 0 : Number(fraction.padEnd(digits, '0')));
  return Number.isSafeInteger(minor) ? minor : null;
}
