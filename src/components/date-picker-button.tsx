import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Platform, Pressable, StyleSheet } from 'react-native';
import { SymbolView } from 'expo-symbols';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Scrim, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { formatDayShort } from '@/utils/dates';

export type DatePickerButtonProps = {
  /** ISO `YYYY-MM-DD` currently selected. */
  dateISO: string;
  onSelect: (dateISO: string) => void;
};

/**
 * Calendar chip in a screen header: shows the selected day and opens the
 * native year/month/day picker in a modal sheet.
 */
export function DatePickerButton({ dateISO, onSelect }: DatePickerButtonProps) {
  const theme = useTheme();
  const colorScheme = useColorScheme();
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);

  const [year, month, day] = dateISO.split('-').map(Number);
  const value = new Date(year, month - 1, day);

  const handleChange = (event: DateTimePickerEvent, picked?: Date) => {
    if (event.type === 'dismissed') {
      setOpen(false);
      return;
    }
    if (picked != null) {
      onSelect(
        `${picked.getFullYear()}-${String(picked.getMonth() + 1).padStart(2, '0')}-${String(
          picked.getDate(),
        ).padStart(2, '0')}`,
      );
      setOpen(false);
    }
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.datePicker.open')}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.chip,
          { backgroundColor: theme.backgroundElement },
          pressed && styles.pressed,
        ]}>
        {Platform.OS === 'ios' && (
          <SymbolView name="calendar" tintColor={theme.text} style={styles.icon} />
        )}
        <ThemedText type="smallBold">{formatDayShort(dateISO, i18n.language)}</ThemedText>
      </Pressable>

      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          accessibilityLabel={t('common.datePicker.close')}
          style={styles.backdrop}
          onPress={() => setOpen(false)}>
          {/* Swallow taps so touching the sheet never dismisses it. */}
          <Pressable style={styles.sheetWrap} onPress={() => {}}>
            <ThemedView type="backgroundElement" style={styles.sheet}>
              <ThemedText type="smallBold">{t('common.datePicker.title')}</ThemedText>
              <DateTimePicker
                value={value}
                mode="date"
                display="inline"
                locale={i18n.language}
                accentColor={theme.accent}
                themeVariant={colorScheme === 'dark' ? 'dark' : 'light'}
                onChange={handleChange}
              />
              <Pressable
                accessibilityRole="button"
                onPress={() => setOpen(false)}
                style={({ pressed }) => [
                  styles.done,
                  { backgroundColor: theme.backgroundSelected },
                  pressed && styles.pressed,
                ]}>
                <ThemedText type="smallBold">{t('common.datePicker.done')}</ThemedText>
              </Pressable>
            </ThemedView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    minHeight: 44,
    justifyContent: 'center',
  },
  icon: {
    width: 18,
    height: 18,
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
  },
  done: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.control,
    minHeight: 44,
  },
});
