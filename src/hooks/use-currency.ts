/**
 * Convenience view over the settings context for the many money-rendering
 * call sites — same public API it had when currency was the only setting.
 */

import { type CurrencyCode } from '@/core/currency';
import { useSettings } from '@/hooks/use-settings';

interface CurrencyValue {
  currency: CurrencyCode;
  setCurrency: (currency: CurrencyCode) => Promise<void>;
}

/** The app's global currency and its setter (Ajustes owns the UI). */
export function useCurrency(): CurrencyValue {
  const { settings, setCurrency } = useSettings();
  return { currency: settings.currency, setCurrency };
}
