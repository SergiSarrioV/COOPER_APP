import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';

import { Entrance } from '@/components/entrance';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import {
  convertWithPairRate,
  dailyChange,
  FX_CURRENCIES,
  fxFractionDigits,
  latestDay,
  pairRate,
  parseFxAmountToMinor,
  type FxCurrency,
} from '@/core/fx';
import { CurrencyPicker } from '@/components/currency-picker';
import { useFx } from '@/hooks/use-fx';
import { useTheme } from '@/hooks/use-theme';
import { formatDayShort } from '@/utils/dates';
import { formatMinorAsCurrency } from '@/utils/money';

export type ConverterScreenProps = {
  onClose: () => void;
};

/**
 * Offline-first currency converter on the ECB daily reference rates: the
 * shown rate is always dated (never pretends to be live), works offline on
 * the last cached day, and falls back to a hand-typed rate when nothing was
 * ever downloaded.
 */
export function ConverterScreen({ onClose }: ConverterScreenProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { loading, series, stale, manual, saveManual } = useFx();

  const [amountText, setAmountText] = useState('100');
  const [from, setFrom] = useState<FxCurrency>('EUR');
  const [to, setTo] = useState<FxCurrency>('NOK');
  const [manualText, setManualText] = useState('');
  const [manualError, setManualError] = useState(false);

  const day = series != null ? latestDay(series) : null;

  // The hand-typed rate serves its own pair in both directions.
  const manualRate =
    manual == null
      ? null
      : manual.from === from && manual.to === to
        ? manual.rate
        : manual.from === to && manual.to === from
          ? 1 / manual.rate
          : null;

  const rate = day != null ? pairRate(day, from, to) : manualRate;
  const usingManual = day == null && manualRate != null;

  const amountMinor = parseFxAmountToMinor(amountText, from);
  const resultMinor =
    amountMinor != null && rate != null ? convertWithPairRate(amountMinor, rate, from, to) : null;

  const change = series != null ? dailyChange(series, from, to) : null;

  const rateFormatter = useMemo(
    () =>
      new Intl.NumberFormat(i18n.language, { minimumFractionDigits: 2, maximumFractionDigits: 4 }),
    [i18n.language],
  );
  const percentFormatter = useMemo(
    () =>
      new Intl.NumberFormat(i18n.language, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    [i18n.language],
  );

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  const submitManualRate = () => {
    const normalized = manualText.trim().replace(',', '.');
    const parsed = /^\d+(\.\d{1,6})?$/.test(normalized) ? Number(normalized) : NaN;
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setManualError(true);
      return;
    }
    setManualError(false);
    void saveManual({ from, to, rate: parsed, setAtISO: new Date().toISOString() });
  };

  // Neutral by design: whether a rise is good or bad depends on the side of
  // the pair, so the arrow never borrows the income/expense green/red.
  const changeLabel =
    change == null
      ? null
      : change.direction === 'flat'
        ? t('converter.change.flat')
        : t(change.direction === 'up' ? 'converter.change.up' : 'converter.change.down', {
            percent: percentFormatter.format(Math.abs(change.percent)),
          });

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled">
          <Entrance index={0} style={styles.headerRow}>
            <ThemedText type="subtitle" style={styles.title}>
              {t('converter.title')}
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('converter.close')}
              onPress={onClose}
              style={({ pressed }) => [
                styles.closeChip,
                { backgroundColor: theme.backgroundElement },
                pressed && styles.pressed,
              ]}>
              <ThemedText type="smallBold">{t('converter.close')}</ThemedText>
            </Pressable>
          </Entrance>

          <Entrance index={1} style={styles.field}>
            <ThemedText type="smallBold">{t('converter.amount.label')}</ThemedText>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="decimal-pad"
              accessibilityLabel={t('converter.amount.label')}
              placeholder={t('converter.amount.placeholder')}
              placeholderTextColor={theme.textSecondary}
              style={[
                styles.input,
                {
                  color: theme.text,
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.backgroundSelected,
                },
              ]}
            />
          </Entrance>

          <Entrance index={2} style={styles.pairBlock}>
            <View style={styles.pickerRow}>
              <ThemedText type="smallBold" themeColor="textSecondary" style={styles.pickerLabel}>
                {t('converter.from')}
              </ThemedText>
              <CurrencyPicker
                label={t('converter.from')}
                currencies={FX_CURRENCIES}
                selected={from}
                onSelect={setFrom}
              />
            </View>
            <View style={styles.swapRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('converter.swap')}
                onPress={swap}
                style={({ pressed }) => [
                  styles.swap,
                  { backgroundColor: theme.accent },
                  pressed && styles.pressed,
                ]}>
                {Platform.OS === 'ios' ? (
                  <SymbolView
                    name="arrow.up.arrow.down"
                    tintColor={theme.onAccent}
                    style={styles.swapIcon}
                  />
                ) : (
                  <ThemedText type="smallBold" themeColor="onAccent">
                    ⇅
                  </ThemedText>
                )}
              </Pressable>
            </View>
            <View style={styles.pickerRow}>
              <ThemedText type="smallBold" themeColor="textSecondary" style={styles.pickerLabel}>
                {t('converter.to')}
              </ThemedText>
              <CurrencyPicker
                label={t('converter.to')}
                currencies={FX_CURRENCIES}
                selected={to}
                onSelect={setTo}
              />
            </View>
          </Entrance>

          {!loading && day == null && manualRate == null && (
            <Entrance index={3}>
              <ThemedView type="backgroundElement" style={styles.card}>
                <ThemedText type="smallBold">{t('converter.manual.title')}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {t('converter.manual.body', { from, to })}
                </ThemedText>
                <ThemedText type="smallBold">
                  {t('converter.manual.rateLabel', { from, to })}
                </ThemedText>
                <TextInput
                  value={manualText}
                  onChangeText={setManualText}
                  keyboardType="decimal-pad"
                  accessibilityLabel={t('converter.manual.rateLabel', { from, to })}
                  placeholder={t('converter.manual.placeholder')}
                  placeholderTextColor={theme.textSecondary}
                  style={[
                    styles.input,
                    {
                      color: theme.text,
                      backgroundColor: theme.backgroundSelected,
                      borderColor: manualError ? theme.danger : theme.backgroundSelected,
                    },
                  ]}
                />
                {manualError && (
                  <ThemedText type="small" style={{ color: theme.danger }}>
                    {t('converter.manual.invalid')}
                  </ThemedText>
                )}
                <Pressable
                  accessibilityRole="button"
                  onPress={submitManualRate}
                  style={({ pressed }) => [
                    styles.saveManual,
                    { backgroundColor: theme.accent },
                    pressed && styles.pressed,
                  ]}>
                  <ThemedText type="smallBold" themeColor="onAccent">
                    {t('converter.manual.save')}
                  </ThemedText>
                </Pressable>
              </ThemedView>
            </Entrance>
          )}

          {rate != null && (
            <Entrance index={3}>
              <ThemedView type="backgroundElement" style={styles.card}>
                <ThemedText type="smallBold" themeColor="textSecondary">
                  {t('converter.result')}
                </ThemedText>
                <ThemedText type="display" style={styles.result} numberOfLines={1}>
                  {resultMinor != null
                    ? formatMinorAsCurrency(resultMinor, i18n.language, to, fxFractionDigits(to))
                    : '—'}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {t('converter.rateLine', { from, rate: rateFormatter.format(rate), to })}
                </ThemedText>
                {day != null && (
                  <ThemedText type="small" themeColor="textSecondary">
                    {t('converter.rateAsOf', { date: formatDayShort(day.dateISO, i18n.language) })}
                    {stale ? ` · ${t('converter.offlineNote')}` : ''}
                  </ThemedText>
                )}
                {changeLabel != null && (
                  <View style={styles.changeRow}>
                    {change != null && change.direction !== 'flat' && (
                      <ThemedText type="smallBold">
                        {change.direction === 'up' ? '▲' : '▼'}
                      </ThemedText>
                    )}
                    <ThemedText type="small" themeColor="textSecondary">
                      {changeLabel}
                    </ThemedText>
                  </View>
                )}
                {usingManual && manual != null && (
                  <ThemedText type="small" themeColor="textSecondary">
                    {t('converter.manual.usingNote', {
                      date: formatDayShort(manual.setAtISO.slice(0, 10), i18n.language),
                    })}
                  </ThemedText>
                )}
              </ThemedView>
            </Entrance>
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    gap: Spacing.three,
    padding: Spacing.four,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  title: {
    flex: 1,
  },
  closeChip: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    minHeight: 44,
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  field: {
    gap: Spacing.two,
  },
  input: {
    borderWidth: 1,
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
    minHeight: 44,
  },
  pairBlock: {
    gap: Spacing.two,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  pickerLabel: {
    width: 48,
  },
  swapRow: {
    alignItems: 'center',
  },
  swap: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swapIcon: {
    width: 20,
    height: 20,
  },
  card: {
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  result: {
    marginVertical: Spacing.one,
  },
  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  saveManual: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.control,
    minHeight: 44,
  },
});
