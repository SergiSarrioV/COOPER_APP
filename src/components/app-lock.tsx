import { Image } from 'expo-image';
import * as LocalAuthentication from 'expo-local-authentication';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Pressable, StyleSheet, View, type AppStateStatus } from 'react-native';

import { splashLogoSource } from '@/components/splash-logo';
import { ThemedText } from '@/components/themed-text';
import { BrandSplash, Radius, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSettings } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';

/**
 * App-shell gate for the biometric lock setting. While the lock is on:
 * cold starts and returns from background land on an opaque lock screen that
 * prompts Face ID / Touch ID (falling back to the device passcode), and the
 * content is covered whenever the app is not active so the iOS app switcher
 * never snapshots financial data.
 */
export function AppLock() {
  const theme = useTheme();
  const { t } = useTranslation();
  const colorScheme = useColorScheme();
  const { settings, ready } = useSettings();
  const [locked, setLocked] = useState(true);
  const [failed, setFailed] = useState(false);
  const [appState, setAppState] = useState<AppStateStatus>(AppState.currentState);
  const authInFlight = useRef(false);

  const enabled = settings.biometricLock;

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      setAppState(next);
      // 'inactive' is NOT a relock trigger: the system Face ID prompt itself
      // sends the app inactive, and so does pulling down Control Center.
      if (next === 'background') {
        setLocked(true);
        setFailed(false);
      }
    });
    return () => subscription.remove();
  }, []);

  const authenticate = useCallback(async () => {
    if (authInFlight.current) {
      return;
    }
    authInFlight.current = true;
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: t('lock.prompt'),
        cancelLabel: t('lock.cancel'),
      });
      if (result.success) {
        setLocked(false);
        setFailed(false);
      } else {
        setFailed(true);
      }
    } catch {
      setFailed(true);
    } finally {
      authInFlight.current = false;
    }
  }, [t]);

  // Prompt as soon as the lock screen is actually in front of the user
  // (deferred a tick so the cover paints first). After a failure/cancel the
  // retry is manual — auto-reprompting would loop, because dismissing the
  // system prompt re-activates the app.
  useEffect(() => {
    if (!(ready && enabled && locked && !failed && appState === 'active')) {
      return;
    }
    const timer = setTimeout(() => {
      void authenticate();
    }, 0);
    return () => clearTimeout(timer);
  }, [ready, enabled, locked, failed, appState, authenticate]);

  // Until the stored setting is known, cover everything: flashing data to a
  // user who locks their finances is worse than one opaque frame for the rest.
  if (!ready) {
    return <CoverView colorScheme={colorScheme} />;
  }
  if (!enabled) {
    return null;
  }
  if (locked) {
    return (
      <CoverView colorScheme={colorScheme}>
        <ThemedText type="subtitle" style={styles.title}>
          {t('lock.title')}
        </ThemedText>
        {failed && (
          <ThemedText type="small" themeColor="textSecondary" style={styles.hint}>
            {t('lock.failed')}
          </ThemedText>
        )}
        <Pressable
          accessibilityRole="button"
          onPress={authenticate}
          style={({ pressed }) => [
            styles.unlockButton,
            { backgroundColor: theme.accent },
            pressed && styles.pressed,
          ]}>
          <ThemedText type="smallBold" themeColor="onAccent">
            {t('lock.unlock')}
          </ThemedText>
        </Pressable>
      </CoverView>
    );
  }
  // Unlocked but backgrounded/inactive: keep the switcher snapshot opaque.
  if (appState !== 'active') {
    return <CoverView colorScheme={colorScheme} />;
  }
  return null;
}

function CoverView({
  colorScheme,
  children,
}: {
  colorScheme: 'light' | 'dark' | null | undefined;
  children?: React.ReactNode;
}) {
  const backgroundColor = colorScheme === 'dark' ? BrandSplash.dark : BrandSplash.light;
  return (
    <View style={[styles.cover, { backgroundColor }]}>
      <Image style={styles.logo} source={splashLogoSource(colorScheme === 'dark')} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    // Above the app, below the splash-handoff overlay (1000).
    zIndex: 900,
  },
  logo: {
    width: 120,
    height: 120,
  },
  title: {
    textAlign: 'center',
  },
  hint: {
    textAlign: 'center',
  },
  unlockButton: {
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    minHeight: 44,
    minWidth: 160,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
