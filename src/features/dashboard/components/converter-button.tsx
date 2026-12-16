import { useTranslation } from 'react-i18next';
import { Platform, Pressable, StyleSheet } from 'react-native';
import { SymbolView } from 'expo-symbols';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { isFeatureLocked } from '@/core/pro';
import { useConverterSheet } from '@/hooks/use-converter-sheet';
import { useEntitlement } from '@/hooks/use-entitlement';
import { usePaywall } from '@/hooks/use-paywall';
import { useTheme } from '@/hooks/use-theme';

/**
 * Header chip that opens the currency-converter sheet (shell chrome — the
 * sheet itself is mounted in the root layout; features can't import each
 * other, so the connection travels through `use-converter-sheet`).
 */
export function ConverterButton() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { open: openConverter } = useConverterSheet();
  const { open: openPaywall } = usePaywall();
  // The converter is Pro. Locked users get the paywall instead of the sheet;
  // the chip stays visible as the upsell surface.
  const { isPro } = useEntitlement();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('converter.open')}
      onPress={isFeatureLocked('converter', isPro) ? openPaywall : openConverter}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: theme.backgroundElement },
        pressed && styles.pressed,
      ]}>
      {Platform.OS === 'ios' ? (
        <SymbolView name="arrow.left.arrow.right" tintColor={theme.text} style={styles.icon} />
      ) : (
        <ThemedText type="smallBold">⇄</ThemedText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: Radius.pill,
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    width: 18,
    height: 18,
  },
  pressed: {
    opacity: 0.7,
  },
});
