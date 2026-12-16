import '@/i18n';

import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import { AddMovementFab } from '@/components/add-movement-fab';
import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AppLock } from '@/components/app-lock';
import { AppTabs } from '@/components/app-tabs';
import { ConverterSheet } from '@/features/converter';
import { OnboardingGate } from '@/features/onboarding';
import { PaywallSheet } from '@/features/paywall';
import { useCloseReminderHandler } from '@/hooks/use-close-reminder';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { ConverterSheetProvider } from '@/hooks/use-converter-sheet';
import { EntitlementProvider } from '@/hooks/use-entitlement';
import { PaywallProvider } from '@/hooks/use-paywall';
import { useQuickAddSync } from '@/hooks/use-quick-add-sync';
import { SettingsProvider } from '@/hooks/use-settings';
import { useWidgetSync } from '@/hooks/use-widget-sync';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  // useColorScheme reads the settings context, so the themed shell must be a
  // child of the provider.
  return (
    <SettingsProvider>
      <EntitlementProvider>
        <ConverterSheetProvider>
          <PaywallProvider>
            <ThemedShell />
          </PaywallProvider>
        </ConverterSheetProvider>
      </EntitlementProvider>
    </SettingsProvider>
  );
}

function ThemedShell() {
  const colorScheme = useColorScheme();
  // Republishes the month summary to the home-screen widget (iOS only).
  useWidgetSync();
  // Publishes the quick-add catalog and drains the App Intent's queue into
  // the Registro on every foreground (iOS only).
  useQuickAddSync();
  // Shows the monthly-close reminder as a banner if it fires in-app.
  useCloseReminderHandler();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <AppLock />
      <OnboardingGate />
      <AppTabs />
      <AddMovementFab />
      <ConverterSheet />
      <PaywallSheet />
    </ThemeProvider>
  );
}
