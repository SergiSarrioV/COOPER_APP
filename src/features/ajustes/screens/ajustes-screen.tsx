import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CurrencyPicker } from '@/components/currency-picker';
import { Entrance } from '@/components/entrance';
import { ProGate } from '@/components/pro-gate';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { CURRENCIES, type CurrencyCode } from '@/core/currency';
import {
  LANGUAGE_SETTINGS,
  type LanguageSetting,
  type ThemeMode,
} from '@/data/settings-repository';
import { useCurrency } from '@/hooks/use-currency';
import { useSettings } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { formatCentsAsCurrency } from '@/utils/money';

import { BackupSection } from '../components/backup-section';
import { DataResetSection } from '../components/data-reset-section';
import { DeviceSection } from '../components/device-section';
import { HelpSection } from '../components/help-section';
import { ProSection } from '../components/pro-section';
import { SecondaryCurrencySection } from '../components/secondary-currency-section';

type Section = 'currency' | 'theme' | 'language';

/** Theme segment order: light → dark → system (daily glance first). */
const THEME_ORDER: readonly ThemeMode[] = ['light', 'dark', 'system'];

export function AjustesScreen() {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { currency, setCurrency } = useCurrency();
  const { settings, setThemeMode, setLanguage } = useSettings();
  const [saveFailed, setSaveFailed] = useState<Section | null>(null);

  const guarded = (section: Section, action: () => Promise<void>) => async () => {
    try {
      await action();
      setSaveFailed(null);
    } catch {
      setSaveFailed(section);
      AccessibilityInfo.announceForAccessibility(t('ajustes.errors.saveFailed'));
    }
  };

  const saveError = (section: Section) =>
    saveFailed === section && (
      <ThemedText type="small" themeColor="danger">
        {t('ajustes.errors.saveFailed')}
      </ThemedText>
    );

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          <Entrance index={0} style={styles.header}>
            <ThemedText
              type="subtitle"
              style={styles.title}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}>
              {t('ajustes.title')}
            </ThemedText>
          </Entrance>

          <Entrance index={1}>
            <ProSection />
          </Entrance>

          <Entrance index={2} style={styles.section}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              {t('ajustes.appearance.title')}
            </ThemedText>
            <ThemedView type="backgroundElement" style={styles.card}>
              <View style={styles.segmentRow}>
                {THEME_ORDER.map((mode: ThemeMode) => {
                  const selected = mode === settings.themeMode;
                  return (
                    <Pressable
                      key={mode}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={guarded('theme', () => setThemeMode(mode))}
                      style={({ pressed }) => [
                        styles.segment,
                        { backgroundColor: selected ? theme.accent : theme.backgroundSelected },
                        pressed && styles.pressed,
                      ]}>
                      <ThemedText
                        type="smallBold"
                        themeColor={selected ? 'onAccent' : 'textSecondary'}
                        numberOfLines={1}
                        adjustsFontSizeToFit>
                        {t(`ajustes.theme.options.${mode}`)}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>
              {saveError('theme')}

              <View style={styles.chipWrap}>
                {LANGUAGE_SETTINGS.map((language: LanguageSetting) => {
                  const selected = language === settings.language;
                  return (
                    <Pressable
                      key={language}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={guarded('language', () => setLanguage(language))}
                      style={({ pressed }) => [
                        styles.chip,
                        { backgroundColor: selected ? theme.accent : theme.backgroundSelected },
                        pressed && styles.pressed,
                      ]}>
                      <ThemedText type="smallBold" themeColor={selected ? 'onAccent' : 'text'}>
                        {t(`ajustes.language.options.${language}`)}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>
              {saveError('language')}
            </ThemedView>
          </Entrance>

          <Entrance index={3} style={styles.section}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              {t('ajustes.money.title')}
            </ThemedText>
            <ThemedView type="backgroundElement" style={styles.card}>
              <CurrencyPicker
                label={t('ajustes.currency.title')}
                currencies={CURRENCIES}
                selected={currency}
                onSelect={(code: CurrencyCode) => void guarded('currency', () => setCurrency(code))()}
                chipSurface="backgroundSelected"
                active
                nameNamespace="finance"
              />
              <ThemedText type="small" themeColor="textSecondary">
                {t('ajustes.currency.example', {
                  amount: formatCentsAsCurrency(123456700, i18n.language, currency),
                })}
              </ThemedText>
              <ThemedText type="small" themeColor="danger">
                {t('ajustes.currency.warning')}
              </ThemedText>
              {saveError('currency')}

              <View
                style={[
                  styles.secondaryBlock,
                  { borderTopColor: theme.backgroundSelected },
                ]}>
                <ProGate title={t('pro.paywall.benefits.converter')} body={t('pro.lock.body')}>
                  <SecondaryCurrencySection embedded />
                </ProGate>
              </View>
            </ThemedView>
          </Entrance>

          <Entrance index={4}>
            <DeviceSection />
          </Entrance>

          <Entrance index={5}>
            <BackupSection />
          </Entrance>

          <Entrance index={6}>
            <HelpSection />
          </Entrance>

          <Entrance index={7}>
            <DataResetSection />
          </Entrance>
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
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.three,
  },
  header: {
    gap: Spacing.two,
  },
  title: {
    flexShrink: 1,
    minWidth: 0,
  },
  section: {
    gap: Spacing.two,
  },
  card: {
    padding: Spacing.three,
    borderRadius: Radius.card,
    gap: Spacing.two,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.control,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.one,
    minHeight: 44,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    minHeight: 44,
    justifyContent: 'center',
  },
  secondaryBlock: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: Spacing.two,
    gap: Spacing.two,
  },
  pressed: {
    opacity: 0.7,
  },
});
