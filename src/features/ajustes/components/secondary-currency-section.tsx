import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { CurrencyPicker } from '@/components/currency-picker';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { FX_CURRENCIES, isFxCurrency, type FxCurrency } from '@/core/fx';
import { useConverterSheet } from '@/hooks/use-converter-sheet';
import { useCurrency } from '@/hooks/use-currency';
import { useSettings } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';

export type SecondaryCurrencySectionProps = ViewProps & {
  /** Inside the Dinero card — no outer title/card. */
  embedded?: boolean;
};

/**
 * Secondary currency + converter entry. Display-only conversion.
 */
export function SecondaryCurrencySection({
  embedded = false,
  style,
  ...rest
}: SecondaryCurrencySectionProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { currency } = useCurrency();
  const { settings, setSecondaryCurrency } = useSettings();
  const { open: openConverter } = useConverterSheet();
  const [saveFailed, setSaveFailed] = useState(false);

  const secondary = settings.secondaryCurrency;
  const pickerSelected = secondary ?? (currency === 'EUR' ? 'NOK' : 'EUR');

  const save = async (next: FxCurrency | null) => {
    try {
      await setSecondaryCurrency(next);
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
      AccessibilityInfo.announceForAccessibility(t('ajustes.errors.saveFailed'));
    }
  };

  const body = (
    <>
      {embedded && (
        <ThemedText type="smallBold">{t('ajustes.secondary.title')}</ThemedText>
      )}
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: secondary == null }}
          onPress={() => void save(null)}
          style={({ pressed }) => [
            styles.noneChip,
            { backgroundColor: secondary == null ? theme.accent : theme.backgroundSelected },
            pressed && styles.pressed,
          ]}>
          <ThemedText type="smallBold" themeColor={secondary == null ? 'onAccent' : 'text'}>
            {t('ajustes.secondary.none')}
          </ThemedText>
        </Pressable>
        <CurrencyPicker
          label={t('ajustes.secondary.pickerLabel')}
          currencies={FX_CURRENCIES}
          selected={pickerSelected}
          onSelect={(code) => void save(code)}
          chipSurface="backgroundSelected"
          active={secondary != null}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('converter.open')}
        accessibilityHint={t('ajustes.secondary.help', { currency })}
        onPress={openConverter}
        style={({ pressed }) => [
          styles.converterButton,
          { borderColor: theme.backgroundSelected },
          pressed && styles.pressed,
        ]}>
        <ThemedText type="smallBold" themeColor="accentText">
          {t('ajustes.secondary.openConverter')}
        </ThemedText>
      </Pressable>
      {!isFxCurrency(currency) && (
        <ThemedText type="small" themeColor="danger">
          {t('ajustes.secondary.unsupported', { currency })}
        </ThemedText>
      )}
      {saveFailed && (
        <ThemedText type="small" themeColor="danger">
          {t('ajustes.errors.saveFailed')}
        </ThemedText>
      )}
    </>
  );

  if (embedded) {
    return (
      <View style={[styles.embedded, style]} {...rest}>
        {body}
      </View>
    );
  }

  return (
    <View style={[styles.section, style]} {...rest}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        {t('ajustes.secondary.title')}
      </ThemedText>
      <ThemedView type="backgroundElement" style={styles.card}>
        {body}
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  embedded: {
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
  },
  noneChip: {
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.three,
    minHeight: 44,
    justifyContent: 'center',
  },
  converterButton: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.three,
  },
  pressed: {
    opacity: 0.7,
  },
});
