/**
 * Money helpers — pure TypeScript, no React.
 *
 * Everywhere in COOPER an amount is an INTEGER number of minor units of the
 * app's global currency (cents for 2-decimal currencies, whole units for
 * 0-decimal ones like CLP/COP). Display units only exist at the two edges
 * handled here: parsing user input and formatting for display.
 */

import {
  currencyFractionDigits,
  minorUnitFactor,
  type CurrencyCode,
} from '@/core/currency';

/** Symbol stripped from user input, per currency. */
const CURRENCY_SIGNS: Record<CurrencyCode, string> = {
  NOK: 'kr',
  EUR: '€',
  USD: '$',
  GBP: '£',
  MXN: '$',
  BRL: 'R$',
  PEN: 'S/',
  ARS: '$',
  COP: '$',
  CLP: '$',
};

/** Non-breaking (U+00A0) and narrow non-breaking (U+202F) spaces. */
const EXOTIC_SPACES_RE = /[  ]/g;

/** Allowed characters once the currency sign has been stripped. */
const VALID_CHARS_RE = /^[\d., ]+$/;

/** Exactly 1–2 digits — the only valid decimal fraction. */
const DECIMAL_TAIL_RE = /^\d{1,2}$/;

/** An ungrouped run of digits, e.g. "0", "07", "123456". */
const PLAIN_DIGITS_RE = /^\d+$/;

/** First group of a grouped integer: 1–3 digits, no leading zero. */
const FIRST_GROUP_RE = /^[1-9]\d{0,2}$/;

/** Every group after the first must be exactly 3 digits. */
const INNER_GROUP_RE = /^\d{3}$/;

/**
 * Parses a user-typed amount into integer minor units of `currency`.
 *
 * Accepts Spanish and English formats, with an optional leading/trailing
 * currency sign and surrounding spaces. Disambiguation rule: the LAST `.` or
 * `,` is the decimal separator if (and only if) it is followed by exactly
 * 1–2 digits at the end of the string; every other `.`/`,`/space is
 * thousands grouping. Spaces are never decimal separators.
 *
 * For 2-decimal currencies (EUR, USD, …): "1.234,56" → 123456.
 * For 0-decimal currencies (CLP, COP): decimals are a typo, not a fraction —
 * "1.500" → 1500 (grouping), "12,50" → null.
 *
 * Rejected (→ null): empty, negatives, letters, trailing separators, mixed
 * grouping, malformed groups (full case list mirrors the original
 * `parseEurosToCents`; the fraction is capped at the currency's digits so
 * minor units are computed exactly with integer arithmetic).
 */
export function parseAmountToCents(input: string, currency: CurrencyCode): number | null {
  const sign = CURRENCY_SIGNS[currency];
  const fractionDigits = currencyFractionDigits(currency);

  // 1) Normalise: unify non-breaking/narrow spaces, trim, strip one currency
  //    sign at either edge. Any sign left after that is invalid.
  let text = input.replace(EXOTIC_SPACES_RE, ' ').trim();
  if (text.startsWith(sign)) {
    text = text.slice(sign.length).trim();
  } else if (text.endsWith(sign)) {
    text = text.slice(0, -sign.length).trim();
  }

  // 2) Charset gate: rejects empty input, negatives ("-"), "+", letters,
  //    scientific notation and any remaining currency sign.
  if (!VALID_CHARS_RE.test(text)) {
    return null;
  }

  // 3) Locate the decimal separator, if any. Only the LAST "." or "," can
  //    be one, and only when followed by exactly 1–2 digits at the end.
  const lastSeparatorIndex = Math.max(text.lastIndexOf('.'), text.lastIndexOf(','));

  let integerText = text;
  let fractionText = '';
  if (lastSeparatorIndex !== -1) {
    const tail = text.slice(lastSeparatorIndex + 1);
    if (DECIMAL_TAIL_RE.test(tail)) {
      integerText = text.slice(0, lastSeparatorIndex);
      fractionText = tail;
    }
  }

  // 0-decimal currencies have no valid fraction: "12,50" is a typo — but a
  // 3-digit tail ("1.500") was already classified as grouping above.
  if (fractionText !== '' && fractionDigits === 0) {
    return null;
  }

  // 4) Validate the integer part.
  let integerDigits: string;
  if (integerText === '') {
    // ",50" / ".50" — a missing integer part is only valid with a fraction.
    if (fractionText === '') {
      return null;
    }
    integerDigits = '0';
  } else if (PLAIN_DIGITS_RE.test(integerText)) {
    // Ungrouped digits, any length.
    integerDigits = integerText;
  } else {
    // Grouped digits: one consistent grouping character, first group 1–3
    // digits without a leading zero, every following group exactly 3.
    const groupingChars = new Set(integerText.replace(/\d/g, ''));
    if (groupingChars.size !== 1) {
      return null;
    }
    const groups = integerText.split(/[., ]/);
    if (!FIRST_GROUP_RE.test(groups[0])) {
      return null;
    }
    for (const group of groups.slice(1)) {
      if (!INNER_GROUP_RE.test(group)) {
        return null;
      }
    }
    integerDigits = groups.join('');
  }

  // 5) Exact integer arithmetic: for EUR, "5" → 50 cents, "56" → 56 cents.
  const units = Number(integerDigits);
  const fractionMinor =
    fractionText === '' ? 0 : Number(fractionText.padEnd(fractionDigits, '0'));
  const cents = units * minorUnitFactor(currency) + fractionMinor;
  return Number.isSafeInteger(cents) ? cents : null;
}

/**
 * Formats integer minor units as a plain, editable string for prefilling a
 * text input — no grouping, no currency sign, locale decimal separator
 * (',' for Spanish, '.' otherwise). Inverse of `parseAmountToCents`, so the
 * round-trip holds in both locales and all currencies. Missing/zero/negative
 * amounts yield '' so empty form fields stay empty.
 */
export function formatCentsAsEditableAmount(
  cents: number | null | undefined,
  languageTag: string,
  currency: CurrencyCode,
): string {
  if (cents == null || cents <= 0) {
    return '';
  }
  const factor = minorUnitFactor(currency);
  const units = Math.floor(cents / factor);
  const rest = cents % factor;
  if (rest === 0) {
    return String(units);
  }
  const separator = languageTag.startsWith('es') ? ',' : '.';
  return `${units}${separator}${String(rest).padStart(currencyFractionDigits(currency), '0')}`;
}

/** One formatter per language+currency; construction is expensive. */
const currencyFormatters = new Map<string, Intl.NumberFormat>();

/**
 * Formats integer minor units of an ARBITRARY ISO-4217 code — the FX
 * converter deals in ECB currencies beyond the app's own list, so the
 * fraction digits come from the caller's domain table instead of ours.
 */
export function formatMinorAsCurrency(
  minor: number,
  languageTag: string,
  currencyCode: string,
  fractionDigits: number,
): string {
  const key = `${languageTag}|${currencyCode}|${fractionDigits}`;
  let formatter = currencyFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(languageTag, {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    });
    currencyFormatters.set(key, formatter);
  }
  return formatter.format(minor / 10 ** fractionDigits);
}

/**
 * Formats integer minor units as a localized currency string, e.g.
 * `formatCentsAsCurrency(123456, 'es-ES', 'EUR')` → "1.234,56 €" and
 * `formatCentsAsCurrency(1500, 'es-CL', 'CLP')` → "$1.500".
 */
export function formatCentsAsCurrency(
  cents: number,
  languageTag: string,
  currency: CurrencyCode,
): string {
  const key = `${languageTag}|${currency}`;
  let formatter = currencyFormatters.get(key);
  if (!formatter) {
    const fractionDigits = currencyFractionDigits(currency);
    formatter = new Intl.NumberFormat(languageTag, {
      style: 'currency',
      currency,
      // Forced from our table so 0-decimal currencies stay 0-decimal across
      // JS engines with divergent CLDR data.
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    });
    currencyFormatters.set(key, formatter);
  }
  return formatter.format(cents / minorUnitFactor(currency));
}
