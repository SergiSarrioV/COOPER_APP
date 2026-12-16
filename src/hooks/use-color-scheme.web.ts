import { useSyncExternalStore } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';

import { useSettings } from '@/hooks/use-settings';

const subscribe = () => () => {};

/**
 * Same contract as the native hook (Ajustes override, else system scheme),
 * but to support static rendering the value is re-calculated client-side:
 * before hydration it is always 'light'.
 */
export function useColorScheme(): 'light' | 'dark' {
  const hasHydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const systemScheme = useRNColorScheme();
  const { settings } = useSettings();

  if (!hasHydrated) {
    return 'light';
  }
  if (settings.themeMode !== 'system') {
    return settings.themeMode;
  }
  return systemScheme === 'dark' ? 'dark' : 'light';
}
