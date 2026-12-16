import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDayLong } from '@/utils/dates';

export type DaySeparatorProps = ViewProps & {
  /** ISO `YYYY-MM-DD` day this separator introduces. */
  dateISO: string;
};

/** Day heading between Registro rows: date label plus a thin rule. */
export function DaySeparator({ dateISO, style, ...rest }: DaySeparatorProps) {
  const theme = useTheme();
  const { i18n } = useTranslation();

  return (
    <View
      accessibilityRole="header"
      accessible
      accessibilityLabel={formatDayLong(dateISO, i18n.language)}
      style={[styles.row, style]}
      {...rest}>
      <ThemedText type="small" themeColor="textSecondary">
        {formatDayLong(dateISO, i18n.language)}
      </ThemedText>
      <View style={[styles.rule, { backgroundColor: theme.backgroundSelected }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  rule: {
    flex: 1,
    height: 1,
  },
});
