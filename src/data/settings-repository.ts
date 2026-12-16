/**
 * Persistence for app-level settings. Same corruption policy as the other
 * repositories: reads never throw and fall back to defaults — per field, so
 * one corrupted value never drags the rest down.
 */

import Storage from 'expo-sqlite/kv-store';

import { DEFAULT_CURRENCY, isCurrencyCode, type CurrencyCode } from '@/core/currency';
import {
  DEFAULT_DASHBOARD_LAYOUT,
  normalizeDashboardLayout,
  type DashboardLayout,
} from '@/core/finance';
import { isFxCurrency, type FxCurrency } from '@/core/fx';
import { SHIPPED_LANGUAGE_CODES } from '@/core/language';

const SETTINGS_KEY = 'cooper.settings.v1';

/** Chip order in Ajustes (Sergi: oscuro, claro, según el sistema). */
export const THEME_MODES = ['dark', 'light', 'system'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

/** Shipped languages + 'system' (follow the device locale, like a fresh
 * install). Derived from the single source of truth in `@/core/language`. */
export const LANGUAGE_SETTINGS = [...SHIPPED_LANGUAGE_CODES, 'system'] as const;
export type LanguageSetting = (typeof LANGUAGE_SETTINGS)[number];

/** Which savings card leads the Dashboard pager: the 50/30/20 monthly goal
 * or the personal goals. */
export const SAVINGS_CARD_PINS = ['monthly', 'goals'] as const;
export type SavingsCardPin = (typeof SAVINGS_CARD_PINS)[number];

export interface AppSettings {
  currency: CurrencyCode;
  themeMode: ThemeMode;
  language: LanguageSetting;
  /** Ask for Face ID / Touch ID (or the device passcode) on open and return. */
  biometricLock: boolean;
  /** First-run intro completed (or skipped). Replayable from Ajustes. */
  onboardingDone: boolean;
  /** Monthly-close reminder (local notification on day 1). Device-local,
   * like the lock: notification permission does not travel in backups. */
  closeReminder: boolean;
  /** Informational second currency for the Dashboard hero ("≈ X kr" under
   * Dinero restante); null = off. Display-only — nothing converted is stored. */
  secondaryCurrency: FxCurrency | null;
  /** Card the Dashboard's savings pager shows first. Device-local, like the
   * reminder: a viewing preference that does not travel in backups. */
  savingsCardPin: SavingsCardPin;
  /** Panel section order/visibility. Device-local — a viewing preference that
   * does not travel in backups (same rule as savingsCardPin). */
  dashboardLayout: DashboardLayout;
}

export const DEFAULT_SETTINGS: AppSettings = {
  currency: DEFAULT_CURRENCY,
  themeMode: 'system',
  language: 'system',
  biometricLock: false,
  onboardingDone: false,
  closeReminder: false,
  secondaryCurrency: null,
  savingsCardPin: 'monthly',
  dashboardLayout: DEFAULT_DASHBOARD_LAYOUT,
};

function isThemeMode(value: unknown): value is ThemeMode {
  return typeof value === 'string' && (THEME_MODES as readonly string[]).includes(value);
}

function isLanguageSetting(value: unknown): value is LanguageSetting {
  return typeof value === 'string' && (LANGUAGE_SETTINGS as readonly string[]).includes(value);
}

function isSavingsCardPin(value: unknown): value is SavingsCardPin {
  return typeof value === 'string' && (SAVINGS_CARD_PINS as readonly string[]).includes(value);
}

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await Storage.getItem(SETTINGS_KEY);
    if (raw == null) {
      return DEFAULT_SETTINGS;
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return DEFAULT_SETTINGS;
    }
    const candidate = parsed as Record<string, unknown>;
    return {
      currency: isCurrencyCode(candidate.currency) ? candidate.currency : DEFAULT_CURRENCY,
      themeMode: isThemeMode(candidate.themeMode)
        ? candidate.themeMode
        : DEFAULT_SETTINGS.themeMode,
      language: isLanguageSetting(candidate.language)
        ? candidate.language
        : DEFAULT_SETTINGS.language,
      biometricLock:
        typeof candidate.biometricLock === 'boolean'
          ? candidate.biometricLock
          : DEFAULT_SETTINGS.biometricLock,
      onboardingDone:
        typeof candidate.onboardingDone === 'boolean'
          ? candidate.onboardingDone
          : DEFAULT_SETTINGS.onboardingDone,
      closeReminder:
        typeof candidate.closeReminder === 'boolean'
          ? candidate.closeReminder
          : DEFAULT_SETTINGS.closeReminder,
      secondaryCurrency: isFxCurrency(candidate.secondaryCurrency)
        ? candidate.secondaryCurrency
        : DEFAULT_SETTINGS.secondaryCurrency,
      savingsCardPin: isSavingsCardPin(candidate.savingsCardPin)
        ? candidate.savingsCardPin
        : DEFAULT_SETTINGS.savingsCardPin,
      dashboardLayout: normalizeDashboardLayout(candidate.dashboardLayout),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await Storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
