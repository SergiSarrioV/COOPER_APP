import { useRouter } from 'expo-router';

import { useSettings } from '@/hooks/use-settings';

import { OnboardingScreen } from '../screens/onboarding-screen';

/**
 * Shows the first-run intro until it is completed or skipped. Rendered from
 * the app shell so it covers the tabs; replayable from Ajustes by resetting
 * the `onboardingDone` setting.
 */
export function OnboardingGate() {
  const router = useRouter();
  const { settings, ready, setOnboardingDone } = useSettings();

  if (!ready || settings.onboardingDone) {
    return null;
  }

  return (
    <OnboardingScreen
      onDone={() => {
        void setOnboardingDone(true);
      }}
      onSetupLadder={() => {
        void setOnboardingDone(true);
        router.push('/hierarchy');
      }}
    />
  );
}
