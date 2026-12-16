import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Same union as `Granularity` in `@/core/finance` — redeclared here because
 * the shared design-system layer must not import from core. */
export type PeriodOption = 'day' | 'week' | 'month';

export type PeriodSelectorProps = ViewProps & {
  selected: PeriodOption;
  onSelect: (period: PeriodOption) => void;
};

/** Mes first — default view; Día/Semana are the Pro drill-down. */
const OPTIONS: readonly PeriodOption[] = ['month', 'week', 'day'];

/** Mes / Semana / Día segment — how far a screen's data zooms in. */
export function PeriodSelector({ selected, onSelect, style, ...rest }: PeriodSelectorProps) {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <View
      accessibilityLabel={t('common.a11y.periodSelector')}
      style={[styles.row, style]}
      {...rest}>
      {OPTIONS.map((option) => {
        const isSelected = option === selected;
        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onSelect(option)}
            style={({ pressed }) => [
              styles.segment,
              { backgroundColor: isSelected ? theme.accent : theme.backgroundElement },
              pressed && styles.pressed,
            ]}>
            <ThemedText
              type="smallBold"
              themeColor={isSelected ? 'onAccent' : 'textSecondary'}
              numberOfLines={1}
              adjustsFontSizeToFit>
              {t(`common.period.${option}`)}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.control,
    paddingVertical: Spacing.one,
    minHeight: 44,
  },
  pressed: {
    opacity: 0.7,
  },
});
