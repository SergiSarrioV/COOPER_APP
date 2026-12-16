/**
 * COOPER Pro gating primitives.
 *
 * Lives in the design-system horizontal, so it may read hooks (entitlement,
 * paywall) but NOT core/features. Gating today is simply "locked ⇔ not Pro":
 * the component reads `useEntitlement().isPro` directly rather than importing
 * `core/pro` (which this layer can't), and callers that need per-feature rules
 * (a feature file) pass an already-computed teaser copy in.
 *
 * - `ProGate`      wraps Pro content: renders children when unlocked, a teaser
 *                  card when locked, nothing until the cached flag is ready
 *                  (so no gate flashes before the real state is known).
 * - `ProLockCard`  the teaser card itself (badge + copy + "See COOPER Pro").
 * - `ProLockScreen`a full-screen teaser (for a whole gated tab).
 */

import { type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useEntitlement } from '@/hooks/use-entitlement';
import { usePaywall } from '@/hooks/use-paywall';
import { useTheme } from '@/hooks/use-theme';

interface TeaserCopy {
  /** Teaser heading. Defaults to a generic "Pro feature". */
  title?: string;
  /** Teaser body. Defaults to a generic unlock line. */
  body?: string;
}

/** Teaser card shown in place of locked content. Tapping it opens the paywall. */
export function ProLockCard({ title, body }: TeaserCopy) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { open } = usePaywall();

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <View style={[styles.badge, { backgroundColor: theme.accentSoft }]}>
        <ThemedText type="small" themeColor="accentText">
          ✦ {t('pro.lock.badge')}
        </ThemedText>
      </View>
      <ThemedText type="smallBold">{title ?? t('pro.lock.title')}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {body ?? t('pro.lock.body')}
      </ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('pro.lock.cta')}
        onPress={open}
        style={({ pressed }) => [
          styles.cta,
          { backgroundColor: theme.accent },
          pressed && styles.pressed,
        ]}>
        <ThemedText type="smallBold" themeColor="onAccent">
          {t('pro.lock.cta')}
        </ThemedText>
      </Pressable>
    </ThemedView>
  );
}

/** Wraps Pro-only content: children when unlocked, a teaser when locked. */
export function ProGate({ children, title, body }: TeaserCopy & { children: ReactNode }) {
  const { isPro, ready } = useEntitlement();
  if (!ready) {
    return null;
  }
  if (isPro) {
    return <>{children}</>;
  }
  return <ProLockCard title={title} body={body} />;
}

/** Full-screen teaser for a whole gated tab (e.g. the Escalera). */
export function ProLockScreen({ title, body }: TeaserCopy) {
  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView style={styles.screenSafeArea}>
        <View style={styles.screenCenter}>
          <ProLockCard title={title} body={body} />
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.three,
    borderRadius: Radius.card,
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  badge: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
  },
  cta: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    borderRadius: Radius.control,
    marginTop: Spacing.one,
  },
  pressed: {
    opacity: 0.7,
  },
  screen: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  screenSafeArea: {
    flex: 1,
    maxWidth: MaxContentWidth,
    justifyContent: 'center',
  },
  screenCenter: {
    padding: Spacing.four,
  },
});
