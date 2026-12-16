/**
 * The UI languages COOPER ships — the single source of truth.
 *
 * Spanish is the source language; every other catalog mirrors its key tree.
 * The settings language list, the i18n runtime and the backup validator all
 * derive from here, so adding a language is ONE edit to this array (plus its
 * locale JSON and a static import in `src/i18n/index.ts`, which bundlers
 * require) — the type, the settings chips and the backup validation follow
 * automatically, and drift (e.g. a backup silently rejected for a new
 * language) becomes impossible.
 *
 * Pure TypeScript: no react, react-native, or expo imports.
 */

/** Shipped UI language codes (excludes the 'system' pseudo-option). */
export const SHIPPED_LANGUAGE_CODES = ['es', 'en', 'de', 'it', 'no', 'pt'] as const;
export type ShippedLanguageCode = (typeof SHIPPED_LANGUAGE_CODES)[number];

export function isShippedLanguageCode(value: unknown): value is ShippedLanguageCode {
  return (
    typeof value === 'string' && (SHIPPED_LANGUAGE_CODES as readonly string[]).includes(value)
  );
}

/** A user's language preference: a shipped language or "follow the system". */
export type LanguagePreference = ShippedLanguageCode | 'system';

export function isLanguagePreference(value: unknown): value is LanguagePreference {
  return value === 'system' || isShippedLanguageCode(value);
}
