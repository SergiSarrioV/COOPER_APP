import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Modal, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Scrim, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type CurrencyNameNamespace = 'converter' | 'finance';

export type CurrencyPickerProps<Code extends string> = {
  /** Field caption ("De" / "A") — doubles as the accessibility label. */
  label: string;
  /** Catalog to list — the shared components layer must not import core, so
   * each feature passes its own (the converter/Ajustes pass FX_CURRENCIES). */
  currencies: readonly Code[];
  selected: Code;
  onSelect: (currency: Code) => void;
  /** Chip surface — pass 'backgroundSelected' when the picker already sits
   * on a backgroundElement card (Ajustes) so the chip stays visible. */
  chipSurface?: 'backgroundElement' | 'backgroundSelected';
  /** Accents the chip like a selected Ajustes chip — for consumers where the
   * picker doubles as an on/off choice (the secondary currency). */
  active?: boolean;
  /** i18n catalog for localized names. Default `converter` (FX sheet). */
  nameNamespace?: CurrencyNameNamespace;
};

/**
 * Currency chip that opens a modal list of the given currencies (code +
 * localized name). Same sheet idiom as the dashboard date picker.
 */
export function CurrencyPicker<Code extends string>({
  label,
  currencies,
  selected,
  onSelect,
  chipSurface = 'backgroundElement',
  active = false,
  nameNamespace = 'converter',
}: CurrencyPickerProps<Code>) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const nameKey = (code: string) =>
    nameNamespace === 'finance' ? `finance.currencies.${code}` : `converter.currencies.${code}`;

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${t(nameKey(selected))}`}
        accessibilityState={{ selected: active }}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.chip,
          { backgroundColor: active ? theme.accent : theme[chipSurface] },
          pressed && styles.pressed,
        ]}>
        <ThemedText type="smallBold" themeColor={active ? 'onAccent' : 'text'}>
          {selected}
        </ThemedText>
        <ThemedText
          type="small"
          themeColor={active ? 'onAccent' : 'textSecondary'}
          numberOfLines={1}
          style={styles.name}>
          {t(nameKey(selected))}
        </ThemedText>
      </Pressable>

      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable accessible={false} style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable accessible={false} style={styles.sheetWrap} onPress={() => {}}>
            <ThemedView
              type="backgroundElement"
              onAccessibilityEscape={() => setOpen(false)}
              style={styles.sheet}>
              <ThemedText type="smallBold" style={styles.sheetTitle}>
                {t('converter.picker.title')}
              </ThemedText>
              <FlatList
                data={currencies}
                keyExtractor={(code) => code}
                style={styles.list}
                renderItem={({ item }) => {
                  const isSelected = item === selected;
                  return (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      onPress={() => {
                        onSelect(item);
                        setOpen(false);
                      }}
                      style={({ pressed }) => [
                        styles.row,
                        isSelected && { backgroundColor: theme.accent },
                        pressed && styles.pressed,
                      ]}>
                      <ThemedText type="smallBold" themeColor={isSelected ? 'onAccent' : 'text'}>
                        {item}
                      </ThemedText>
                      <ThemedText
                        type="small"
                        themeColor={isSelected ? 'onAccent' : 'textSecondary'}
                        numberOfLines={1}
                        style={styles.name}>
                        {t(nameKey(item))}
                      </ThemedText>
                    </Pressable>
                  );
                }}
              />
            </ThemedView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  chip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.three,
    minHeight: 44,
  },
  name: {
    flexShrink: 1,
  },
  pressed: {
    opacity: 0.7,
  },
  backdrop: {
    flex: 1,
    backgroundColor: Scrim,
    justifyContent: 'center',
    padding: Spacing.four,
  },
  sheetWrap: {
    alignSelf: 'stretch',
  },
  sheet: {
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.two,
    maxHeight: 480,
  },
  sheetTitle: {
    paddingHorizontal: Spacing.two,
  },
  list: {
    flexGrow: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.two,
    minHeight: 44,
  },
});
