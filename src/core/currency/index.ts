/**
 * Currency domain — the app has ONE global currency (offline-first: no
 * conversion, changing it reinterprets stored amounts). Pure TypeScript.
 *
 * Amounts are stored as integer MINOR units of the active currency
 * (cents for 2-decimal currencies; whole units for 0-decimal ones).
 */

/** Ordered by expected use (Sergi: NOK, EUR, USD primero — 2026-07-09). */
export const CURRENCIES = [
  'NOK',
  'EUR',
  'USD',
  'GBP',
  'MXN',
  'BRL',
  'PEN',
  'ARS',
  'COP',
  'CLP',
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number];

export const DEFAULT_CURRENCY: CurrencyCode = 'EUR';

/**
 * ISO-4217 minor-unit exponent, hardcoded so parsing/formatting stays
 * deterministic across JS engines (COP/CLP are used as 0-decimal in practice).
 */
const FRACTION_DIGITS: Record<CurrencyCode, number> = {
  NOK: 2,
  EUR: 2,
  USD: 2,
  GBP: 2,
  MXN: 2,
  BRL: 2,
  PEN: 2,
  ARS: 2,
  COP: 0,
  CLP: 0,
};

export function currencyFractionDigits(currency: CurrencyCode): number {
  return FRACTION_DIGITS[currency];
}

/** 10^fractionDigits — minor units per whole unit. */
export function minorUnitFactor(currency: CurrencyCode): number {
  return 10 ** FRACTION_DIGITS[currency];
}

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && (CURRENCIES as readonly string[]).includes(value);
}

/**
 * Curated starter-cushion targets for the savings ladder, in minor units —
 * roughly equivalent, psychologically round amounts per currency (decided
 * with Sergi, 2026-07-08). EUR keeps the methodology's original €1,000.
 */
const STARTER_CUSHION_TARGETS: Record<CurrencyCode, number> = {
  NOK: 10_000_00,
  EUR: 1_000_00,
  USD: 1_000_00,
  GBP: 1_000_00,
  MXN: 20_000_00,
  BRL: 6_000_00,
  PEN: 4_000_00,
  ARS: 1_000_000_00,
  COP: 4_000_000,
  CLP: 1_000_000,
};

export function starterCushionTargetCents(currency: CurrencyCode): number {
  return STARTER_CUSHION_TARGETS[currency];
}
