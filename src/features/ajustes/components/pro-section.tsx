import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type ViewProps,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useEntitlement } from '@/hooks/use-entitlement';
import { usePaywall } from '@/hooks/use-paywall';
import { useTheme } from '@/hooks/use-theme';

export type ProSectionProps = ViewProps;

/** One status at a time: the two actions are mutually disabled while busy, so a
 * single line renders the outcome of whichever ran last. */
type ProStatus =
  | 'idle'
  | 'restoring'
  | 'restored'
  | 'none'
  | 'error'
  | 'redeeming'
  | 'redeemOpened'
  | 'redeemError';

/**
 * "COOPER Pro" section of Ajustes. When not Pro it upsells (opens the paywall)
 * and offers "Redeem code" (App Store offer codes); "Restore purchase" is the
 * Apple-required recovery and is always available. When Pro it shows an active
 * confirmation — redeeming is hidden there, the purchase is already owned.
 */
export function ProSection({ style, ...rest }: ProSectionProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { isPro, canRedeem, redeem, restore } = useEntitlement();
  const { open } = usePaywall();
  const [status, setStatus] = useState<ProStatus>('idle');

  const onRestore = async () => {
    setStatus('restoring');
    const outcome = await restore();
    const next: ProStatus =
      outcome === 'restored' ? 'restored' : outcome === 'none' ? 'none' : 'error';
    // Announce the SAME copy the status line renders — the outcome messages
    // live under restored / restoreNone / restoreError, not none / error.
    const messageKey =
      outcome === 'restored' ? 'restored' : outcome === 'none' ? 'restoreNone' : 'restoreError';
    setStatus(next);
    AccessibilityInfo.announceForAccessibility(t(`pro.settings.${messageKey}`));
  };

  const onRedeem = async () => {
    setStatus('redeeming');
    // 'opened' is not success: Apple never says whether a code was entered, so
    // the copy only tells the user what to do next. The grant, if any, lands
    // later through the purchase listener — see the `!isPro` gate below.
    const next: ProStatus = (await redeem()) === 'opened' ? 'redeemOpened' : 'redeemError';
    setStatus(next);
    AccessibilityInfo.announceForAccessibility(t(`pro.settings.${next}`));
  };

  const busy = status === 'restoring' || status === 'redeeming';
  // The redeem lines tell the user to go finish something. Once the code has
  // landed and `isPro` flipped, that instruction contradicts the "Pro activo"
  // header right above it, so it must disappear with the row that produced it.
  // `restored` is the opposite case — a past-tense receipt that only ever shows
  // WITH the active header — so it is deliberately not gated.
  const showRedeemStatus = !isPro;

  return (
    <View style={[styles.container, style]} {...rest}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        {t('pro.settings.title')}
      </ThemedText>
      <ThemedView type="backgroundElement" style={styles.card}>
        {isPro ? (
          <View style={styles.rowText}>
            <ThemedText type="smallBold" themeColor="accentText">
              ✦ {t('pro.settings.active')}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t('pro.settings.activeHint')}
            </ThemedText>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('pro.settings.upsell')}
            accessibilityHint={t('pro.settings.upsellHint')}
            onPress={open}
            style={({ pressed }) => [
              styles.row,
              { backgroundColor: theme.accent },
              pressed && styles.pressed,
            ]}>
            <View style={styles.rowText}>
              <ThemedText type="smallBold" themeColor="onAccent">
                ✦ {t('pro.settings.upsell')}
              </ThemedText>
              <ThemedText type="small" themeColor="onAccent">
                {t('pro.settings.upsellHint')}
              </ThemedText>
            </View>
          </Pressable>
        )}

        {!isPro && canRedeem && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('pro.settings.redeem')}
            accessibilityHint={t('pro.settings.redeemHint')}
            accessibilityState={{ disabled: busy, busy }}
            disabled={busy}
            onPress={() => void onRedeem()}
            style={({ pressed }) => [
              styles.row,
              { backgroundColor: theme.backgroundSelected },
              pressed && styles.pressed,
            ]}>
            <View style={styles.rowText}>
              <ThemedText type="smallBold">{t('pro.settings.redeem')}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {t('pro.settings.redeemHint')}
              </ThemedText>
            </View>
            {status === 'redeeming' && <ActivityIndicator size="small" color={theme.accent} />}
          </Pressable>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('pro.settings.restore')}
          accessibilityHint={t('pro.settings.restoreHint')}
          accessibilityState={{ disabled: busy, busy }}
          disabled={busy}
          onPress={() => void onRestore()}
          style={({ pressed }) => [
            styles.row,
            { backgroundColor: theme.backgroundSelected },
            pressed && styles.pressed,
          ]}>
          <View style={styles.rowText}>
            <ThemedText type="smallBold">{t('pro.settings.restore')}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t('pro.settings.restoreHint')}
            </ThemedText>
          </View>
          {status === 'restoring' && <ActivityIndicator size="small" color={theme.accent} />}
        </Pressable>

        {status === 'restored' && (
          <ThemedText type="small" themeColor="accentText">
            {t('pro.settings.restored')}
          </ThemedText>
        )}
        {status === 'none' && (
          <ThemedText type="small" themeColor="textSecondary">
            {t('pro.settings.restoreNone')}
          </ThemedText>
        )}
        {status === 'error' && (
          <ThemedText type="small" themeColor="danger">
            {t('pro.settings.restoreError')}
          </ThemedText>
        )}
        {showRedeemStatus && status === 'redeemOpened' && (
          <ThemedText type="small" themeColor="textSecondary">
            {t('pro.settings.redeemOpened')}
          </ThemedText>
        )}
        {showRedeemStatus && status === 'redeemError' && (
          <ThemedText type="small" themeColor="danger">
            {t('pro.settings.redeemError')}
          </ThemedText>
        )}
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
  },
  card: {
    padding: Spacing.three,
    borderRadius: Radius.card,
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    minHeight: 44,
  },
  rowText: {
    flex: 1,
    gap: Spacing.half,
  },
  pressed: {
    opacity: 0.7,
  },
});
