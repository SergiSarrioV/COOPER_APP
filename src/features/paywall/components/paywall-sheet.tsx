import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useEntitlement } from '@/hooks/use-entitlement';
import { usePaywall } from '@/hooks/use-paywall';
import { useTheme } from '@/hooks/use-theme';

/** Benefit lines, in sell order. Keys resolve under `pro.paywall.benefits.*`. */
const BENEFITS = ['ladder', 'autoBudget', 'goals', 'analytics', 'converter', 'widgets'] as const;

/**
 * App-shell chrome (mounted once in the root layout): the COOPER Pro paywall as
 * a native page sheet, opened by any locked surface via `usePaywall().open()`.
 * The purchase/restore side effects live in `use-entitlement`; this screen only
 * drives them and reports the outcome.
 */
export function PaywallSheet() {
  const { visible, close } = usePaywall();
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      // Android back button and the iOS swipe-down gesture — both must clear
      // `visible` or the sheet could never reopen.
      onRequestClose={close}
      onDismiss={close}>
      {visible && <PaywallContent onClose={close} />}
    </Modal>
  );
}

function PaywallContent({ onClose }: { onClose: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { isPro, product, canRedeem, purchase, redeem, restore } = useEntitlement();
  const [busy, setBusy] = useState(false);

  const buyLabel = product
    ? t('pro.paywall.buy', { price: product.displayPrice })
    : t('pro.paywall.buyGeneric');

  const onBuy = async () => {
    setBusy(true);
    const outcome = await purchase();
    setBusy(false);
    if (outcome === 'success') {
      onClose();
    } else if (outcome === 'error') {
      Alert.alert(t('pro.paywall.errorTitle'), t('pro.paywall.errorBody'));
    }
    // 'cancelled' → the user backed out; say nothing.
  };

  const onRestore = async () => {
    setBusy(true);
    const outcome = await restore();
    setBusy(false);
    if (outcome === 'restored') {
      Alert.alert(t('pro.paywall.restoredTitle'), t('pro.paywall.restoredBody'));
      onClose();
    } else if (outcome === 'none') {
      Alert.alert(t('pro.paywall.restoreNoneTitle'), t('pro.paywall.restoreNoneBody'));
    } else {
      Alert.alert(t('pro.paywall.errorTitle'), t('pro.paywall.errorBody'));
    }
  };

  const onRedeem = async () => {
    setBusy(true);
    const outcome = await redeem();
    setBusy(false);
    // Apple's sheet IS the feedback when it opens — say nothing then. If the
    // code unlocks Pro, the purchase listener flips `isPro` and the block below
    // swaps this sell copy for the active confirmation, with no effect needed.
    if (outcome === 'unavailable') {
      Alert.alert(t('pro.paywall.redeemErrorTitle'), t('pro.paywall.redeemErrorBody'));
    }
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <ThemedText type="subtitle" style={styles.title}>
              {t('pro.paywall.title')}
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('pro.paywall.close')}
              onPress={onClose}
              style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
              <ThemedText type="linkPrimary">{t('pro.paywall.close')}</ThemedText>
            </Pressable>
          </View>

          <ThemedText type="small" themeColor="textSecondary">
            {t('pro.paywall.subtitle')}
          </ThemedText>

          <ThemedView type="backgroundElement" style={styles.card}>
            {BENEFITS.map((key) => (
              <View key={key} style={styles.benefitRow}>
                <ThemedText type="smallBold" themeColor="accentText">
                  ✦
                </ThemedText>
                <ThemedText type="small" style={styles.benefitText}>
                  {t(`pro.paywall.benefits.${key}`)}
                </ThemedText>
              </View>
            ))}
          </ThemedView>

          {isPro ? (
            // Reached without closing the sheet: an out-of-band grant landed
            // while it was open (a redeemed code, or Ask to Buy approved).
            // Never keep selling something the user already owns.
            <ThemedView type="backgroundElement" style={styles.card}>
              <ThemedText type="smallBold" themeColor="accentText" style={styles.centered}>
                ✦ {t('pro.paywall.active')}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
                {t('pro.paywall.activeBody')}
              </ThemedText>
            </ThemedView>
          ) : (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={buyLabel}
                accessibilityState={{ disabled: busy, busy }}
                disabled={busy}
                onPress={() => void onBuy()}
                style={({ pressed }) => [
                  styles.cta,
                  { backgroundColor: theme.accent },
                  (pressed || busy) && styles.pressed,
                ]}>
                <ThemedText type="smallBold" themeColor="onAccent">
                  {buyLabel}
                </ThemedText>
              </Pressable>

              <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
                {t('pro.paywall.oneTime')}
              </ThemedText>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('pro.paywall.restore')}
                accessibilityState={{ disabled: busy, busy }}
                disabled={busy}
                onPress={() => void onRestore()}
                style={({ pressed }) => [styles.restore, pressed && styles.pressed]}>
                <ThemedText type="linkPrimary">{t('pro.paywall.restore')}</ThemedText>
              </Pressable>

              {canRedeem && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('pro.paywall.redeem')}
                  accessibilityState={{ disabled: busy, busy }}
                  disabled={busy}
                  onPress={() => void onRedeem()}
                  style={({ pressed }) => [styles.restore, pressed && styles.pressed]}>
                  <ThemedText type="linkPrimary">{t('pro.paywall.redeem')}</ThemedText>
                </Pressable>
              )}

              <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
                {t('pro.paywall.legal')}
              </ThemedText>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  safeArea: {
    flex: 1,
    maxWidth: MaxContentWidth,
  },
  scrollContent: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.four,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  title: {
    flex: 1,
  },
  close: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.one,
  },
  card: {
    padding: Spacing.three,
    borderRadius: Radius.card,
    gap: Spacing.two,
  },
  benefitRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  benefitText: {
    flex: 1,
  },
  cta: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    borderRadius: Radius.control,
  },
  restore: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  centered: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
