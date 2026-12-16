/**
 * Render harness for component/UI tests — wraps a component in the SAME model
 * the app runs in (safe-area, real i18n singleton, controllable settings) so
 * tests exercise the true theme/currency/money code paths. Query the result
 * the way a user perceives it: by visible text, role and accessibility label
 * (React Native Testing Library), never by internal props or state.
 *
 * `useSettings` itself is stubbed in jest.setup (persistence is device I/O, not
 * a component's concern); `renderWithProviders({ settings })` controls it.
 */

import { type ReactElement, type ReactNode } from 'react';

import { render, type RenderOptions } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { type AppSettings } from '@/data/settings-repository';
import { i18n } from '@/i18n';

/** iPhone-ish frame + insets so safe-area consumers lay out deterministically. */
const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

export interface ProviderOptions {
  /** App language for this render (default Spanish, the source language). */
  language?: 'es' | 'en';
  /** Overrides merged onto the default test settings (currency, theme, …). */
  settings?: Partial<AppSettings>;
}

/** Merge overrides onto the current (per-test reset) settings the stub reads. */
export function setTestSettings(partial: Partial<AppSettings>): void {
  globalThis.__COOPER_TEST_SETTINGS__ = {
    ...globalThis.__COOPER_TEST_SETTINGS__,
    ...partial,
  };
}

function AllProviders({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={INITIAL_METRICS}>{children}</SafeAreaProvider>;
}

export function renderWithProviders(
  ui: ReactElement,
  { language = 'es', settings, ...options }: ProviderOptions & Omit<RenderOptions, 'wrapper'> = {},
) {
  if (settings) {
    setTestSettings(settings);
  }
  if (i18n.language !== language) {
    void i18n.changeLanguage(language);
  }
  return render(ui, { wrapper: AllProviders, ...options });
}

// Re-export the RNTL API so tests import everything from one place.
export * from '@testing-library/react-native';
