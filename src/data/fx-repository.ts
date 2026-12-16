/**
 * Persistence + fetch for the FX rates (converter feature).
 *
 * One network request per calendar day, against Frankfurter
 * (api.frankfurter.dev — the ECB daily reference rates; anonymous GET, no
 * API key, no personal data leaves the device). The last ~35 days of the
 * full EUR-based table are cached in the key-value store so the converter
 * works offline with the newest cached day, and the series is already there
 * for the daily-variation indicator (and a future mini-chart).
 *
 * Same corruption policy as the other repositories: reads never throw —
 * invalid payloads are dropped and the converter degrades to its manual-
 * rate fallback instead of crashing.
 */

import Storage from 'expo-sqlite/kv-store';

import { isFxCurrency, type FxCurrency, type FxDay, type FxSeries } from '@/core/fx';
import { todayISO } from '@/utils/dates';

const RATES_KEY = 'cooper.fx.rates.v1';
const MANUAL_KEY = 'cooper.fx.manual.v1';

/** How much history to request; ~35 calendar days ≈ 25 ECB banking days. */
const HISTORY_DAYS = 35;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface StoredFxRates {
  /** When the fetch happened (device clock) — staleness is per calendar day. */
  fetchedAtISO: string;
  series: FxSeries;
}

/** User-typed fallback rate for when there is no cache and no network. */
export interface ManualFxRate {
  from: FxCurrency;
  to: FxCurrency;
  /** Units of `to` per 1 unit of `from`; always positive. */
  rate: number;
  setAtISO: string;
}

export async function loadStoredFxRates(): Promise<StoredFxRates | null> {
  try {
    const raw = await Storage.getItem(RATES_KEY);
    if (raw == null) {
      return null;
    }
    return validateStored(JSON.parse(raw));
  } catch {
    return null;
  }
}

/**
 * Returns fresh-enough rates: the cache when it was already fetched today,
 * otherwise fetches and replaces it. On network failure the cache (stale or
 * null) is returned — offline the converter runs on the last known day.
 */
export async function refreshFxRates(): Promise<StoredFxRates | null> {
  const cached = await loadStoredFxRates();
  const today = todayISO();
  if (cached != null && cached.fetchedAtISO.slice(0, 10) === today) {
    return cached;
  }
  try {
    const series = await fetchSeries(today);
    if (series == null) {
      return cached;
    }
    const stored: StoredFxRates = { fetchedAtISO: new Date().toISOString(), series };
    await Storage.setItem(RATES_KEY, JSON.stringify(stored));
    return stored;
  } catch {
    return cached;
  }
}

export async function loadManualFxRate(): Promise<ManualFxRate | null> {
  try {
    const raw = await Storage.getItem(MANUAL_KEY);
    if (raw == null) {
      return null;
    }
    return validateManual(JSON.parse(raw));
  } catch {
    return null;
  }
}

export async function saveManualFxRate(rate: ManualFxRate): Promise<void> {
  await Storage.setItem(MANUAL_KEY, JSON.stringify(rate));
}

async function fetchSeries(todayISODate: string): Promise<FxSeries | null> {
  const start = isoDaysBefore(todayISODate, HISTORY_DAYS);
  // Open-ended range = "from start until the latest published day".
  const response = await fetch(`https://api.frankfurter.dev/v1/${start}..?base=EUR`);
  if (!response.ok) {
    return null;
  }
  return parseSeries(await response.json());
}

/** Frankfurter payload → validated ascending FxSeries (null when unusable). */
function parseSeries(payload: unknown): FxSeries | null {
  if (typeof payload !== 'object' || payload === null) {
    return null;
  }
  const candidate = payload as { base?: unknown; rates?: unknown };
  if (candidate.base !== 'EUR' || typeof candidate.rates !== 'object' || candidate.rates == null) {
    return null;
  }
  const days: FxDay[] = [];
  for (const [dateISO, table] of Object.entries(candidate.rates)) {
    const rates = validateDayRates(table);
    if (DATE_RE.test(dateISO) && rates != null) {
      days.push({ dateISO, rates });
    }
  }
  if (days.length === 0) {
    return null;
  }
  days.sort((a, b) => (a.dateISO < b.dateISO ? -1 : 1));
  return { base: 'EUR', days };
}

/** Keeps known currencies with positive finite rates; drops the rest. */
function validateDayRates(table: unknown): Partial<Record<FxCurrency, number>> | null {
  if (typeof table !== 'object' || table === null) {
    return null;
  }
  const rates: Partial<Record<FxCurrency, number>> = {};
  for (const [code, rate] of Object.entries(table)) {
    if (isFxCurrency(code) && typeof rate === 'number' && Number.isFinite(rate) && rate > 0) {
      rates[code] = rate;
    }
  }
  return Object.keys(rates).length > 0 ? rates : null;
}

function validateStored(value: unknown): StoredFxRates | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const candidate = value as { fetchedAtISO?: unknown; series?: unknown };
  if (typeof candidate.fetchedAtISO !== 'string' || typeof candidate.series !== 'object') {
    return null;
  }
  const seriesCandidate = candidate.series as { base?: unknown; days?: unknown };
  if (seriesCandidate?.base !== 'EUR' || !Array.isArray(seriesCandidate.days)) {
    return null;
  }
  const days: FxDay[] = [];
  for (const day of seriesCandidate.days) {
    const entry = day as { dateISO?: unknown; rates?: unknown };
    const rates = validateDayRates(entry?.rates);
    if (typeof entry?.dateISO === 'string' && DATE_RE.test(entry.dateISO) && rates != null) {
      days.push({ dateISO: entry.dateISO, rates });
    }
  }
  if (days.length === 0) {
    return null;
  }
  days.sort((a, b) => (a.dateISO < b.dateISO ? -1 : 1));
  return { fetchedAtISO: candidate.fetchedAtISO, series: { base: 'EUR', days } };
}

function validateManual(value: unknown): ManualFxRate | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const candidate = value as Record<string, unknown>;
  return isFxCurrency(candidate.from) &&
    isFxCurrency(candidate.to) &&
    typeof candidate.rate === 'number' &&
    Number.isFinite(candidate.rate) &&
    candidate.rate > 0 &&
    typeof candidate.setAtISO === 'string'
    ? {
        from: candidate.from,
        to: candidate.to,
        rate: candidate.rate,
        setAtISO: candidate.setAtISO,
      }
    : null;
}

/** ISO date minus `days`, computed in UTC to stay timezone-stable. */
function isoDaysBefore(dateISO: string, days: number): string {
  const [year, month, day] = dateISO.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day - days));
  return date.toISOString().slice(0, 10);
}
