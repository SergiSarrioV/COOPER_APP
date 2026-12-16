/**
 * App-wide settings context (currency, theme mode, language). Lives in the
 * hooks horizontal because every feature renders money and theme; the
 * provider owns load/persist against the settings repository (hooks → data is
 * a sanctioned downward import, like data → core).
 *
 * Side effects owned here: the language setting is applied to the i18next
 * runtime ('system' re-resolves the device locale, like a fresh install).
 * The theme override is consumed by `use-color-scheme`.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { type CurrencyCode } from '@/core/currency';
import { type FxCurrency } from '@/core/fx';
import { type DashboardLayout } from '@/core/finance';
import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  type AppSettings,
  type LanguageSetting,
  type SavingsCardPin,
  type ThemeMode,
} from '@/data/settings-repository';
import { i18n, resolveDeviceLanguage } from '@/i18n';

interface SettingsContextValue {
  settings: AppSettings;
  /** False until the stored settings have been read — gate anything that must
   * not flash the wrong state (the app lock) on it. */
  ready: boolean;
  setCurrency: (currency: CurrencyCode) => Promise<void>;
  setThemeMode: (themeMode: ThemeMode) => Promise<void>;
  setLanguage: (language: LanguageSetting) => Promise<void>;
  setBiometricLock: (biometricLock: boolean) => Promise<void>;
  setOnboardingDone: (onboardingDone: boolean) => Promise<void>;
  setCloseReminder: (closeReminder: boolean) => Promise<void>;
  setSecondaryCurrency: (secondaryCurrency: FxCurrency | null) => Promise<void>;
  setSavingsCardPin: (savingsCardPin: SavingsCardPin) => Promise<void>;
  setDashboardLayout: (dashboardLayout: DashboardLayout) => Promise<void>;
  /** Re-reads the store — for flows that write settings behind the context
   * (restoring a backup). */
  reload: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULT_SETTINGS,
  ready: false,
  setCurrency: async () => {},
  setThemeMode: async () => {},
  setLanguage: async () => {},
  setBiometricLock: async () => {},
  setOnboardingDone: async () => {},
  setCloseReminder: async () => {},
  setSecondaryCurrency: async () => {},
  setSavingsCardPin: async () => {},
  setDashboardLayout: async () => {},
  reload: async () => {},
});

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadSettings().then((loaded) => {
      if (!cancelled) {
        setSettings(loaded);
        setReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep the i18next runtime in sync with the language setting.
  useEffect(() => {
    const target = settings.language === 'system' ? resolveDeviceLanguage() : settings.language;
    if (i18n.language !== target) {
      void i18n.changeLanguage(target);
    }
  }, [settings.language]);

  // Persist first: if the write fails, the UI keeps the stored value.
  const update = useCallback(
    async (patch: Partial<AppSettings>) => {
      const next = { ...settings, ...patch };
      await saveSettings(next);
      setSettings(next);
    },
    [settings],
  );

  const setCurrency = useCallback((currency: CurrencyCode) => update({ currency }), [update]);
  const setThemeMode = useCallback((themeMode: ThemeMode) => update({ themeMode }), [update]);
  const setLanguage = useCallback((language: LanguageSetting) => update({ language }), [update]);
  const setBiometricLock = useCallback(
    (biometricLock: boolean) => update({ biometricLock }),
    [update],
  );
  const setOnboardingDone = useCallback(
    (onboardingDone: boolean) => update({ onboardingDone }),
    [update],
  );
  const setCloseReminder = useCallback(
    (closeReminder: boolean) => update({ closeReminder }),
    [update],
  );
  const setSecondaryCurrency = useCallback(
    (secondaryCurrency: FxCurrency | null) => update({ secondaryCurrency }),
    [update],
  );
  const setSavingsCardPin = useCallback(
    (savingsCardPin: SavingsCardPin) => update({ savingsCardPin }),
    [update],
  );
  const setDashboardLayout = useCallback(
    (dashboardLayout: DashboardLayout) => update({ dashboardLayout }),
    [update],
  );

  const reload = useCallback(async () => {
    setSettings(await loadSettings());
  }, []);

  const value = useMemo(
    () => ({
      settings,
      ready,
      setCurrency,
      setThemeMode,
      setLanguage,
      setBiometricLock,
      setOnboardingDone,
      setCloseReminder,
      setSecondaryCurrency,
      setSavingsCardPin,
      setDashboardLayout,
      reload,
    }),
    [
      settings,
      ready,
      setCurrency,
      setThemeMode,
      setLanguage,
      setBiometricLock,
      setOnboardingDone,
      setCloseReminder,
      setSecondaryCurrency,
      setSavingsCardPin,
      setDashboardLayout,
      reload,
    ],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

/** The app's settings and their setters (Ajustes owns the UI). */
export function useSettings(): SettingsContextValue {
  return useContext(SettingsContext);
}
