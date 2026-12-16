import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, type ViewProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatMonthKey } from '@/utils/dates';

export type MonthSelectorProps = ViewProps & {
  months: string[];
  selected: string;
  onSelect: (monthKey: string) => void;
};

/** Horizontal pill selector — the screen reacts to the chosen month. */
export function MonthSelector({ months, selected, onSelect, style, ...rest }: MonthSelectorProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={t('common.a11y.monthSelector')}
      contentContainerStyle={styles.content}
      style={style}
      {...rest}>
      {months.map((monthKey) => {
        const isSelected = monthKey === selected;
        const label = formatMonthKey(monthKey, i18n.language);
        return (
          <Pressable
            key={monthKey}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={t('common.a11y.selectMonth', { month: label })}
            onPress={() => onSelect(monthKey)}
            style={({ pressed }) => [
              styles.pill,
              { backgroundColor: isSelected ? theme.accent : theme.backgroundElement },
              pressed && styles.pressed,
            ]}>
            <ThemedText type="smallBold" themeColor={isSelected ? 'onAccent' : 'textSecondary'}>
              {label}
            </ThemedText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: Spacing.two,
  },
  pill: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    minHeight: 44,
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
