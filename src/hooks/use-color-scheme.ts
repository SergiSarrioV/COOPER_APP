import { useColorScheme as useSystemColorScheme } from 'react-native';

import { useSettings } from '@/hooks/use-settings';

/**
 * The scheme the app should render with: the Ajustes theme override, or the
 * system scheme when the setting is 'system'. Every dark-mode decision in the
 * app goes through this hook, so the override applies everywhere at once.
 */
export function useColorScheme(): 'light' | 'dark' {
  const systemScheme = useSystemColorScheme();
  const { settings } = useSettings();
  if (settings.themeMode !== 'system') {
    return settings.themeMode;
  }
  return systemScheme === 'dark' ? 'dark' : 'light';
}
