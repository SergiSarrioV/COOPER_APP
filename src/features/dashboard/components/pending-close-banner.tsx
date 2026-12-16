import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatMonthKey } from '@/utils/dates';

export type PendingCloseBannerProps = ViewProps & {
  /** `YYYY-MM` of the month waiting to be closed. */
  monthKey: string;
  /** Jumps the dashboard to that month (the check lives at its end). */
  onPress: (monthKey: string) => void;
};

/**
 * Callout shown while the previous month is still unclosed. It exists
 * because the Check Mensual lives at the bottom of the scroll — this is the
 * visible nudge at the top that points there.
 */
export function PendingCloseBanner({ monthKey, onPress, style, ...rest }: PendingCloseBannerProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();

  const month = formatMonthKey(monthKey, i18n.language);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('dashboard.pendingClose.title', { month })}. ${t('dashboard.pendingClose.body')}`}
      onPress={() => onPress(monthKey)}
      style={({ pressed }) => pressed && styles.pressed}>
      <ThemedView
        type="backgroundElement"
        style={[styles.container, { borderColor: theme.accent }, style]}
        {...rest}>
        <View style={styles.textColumn}>
          <ThemedText type="smallBold">{t('dashboard.pendingClose.title', { month })}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t('dashboard.pendingClose.body')}
          </ThemedText>
        </View>
        <ThemedText type="smallBold" themeColor="accentText">
          →
        </ThemedText>
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.card,
    borderWidth: 1,
  },
  textColumn: {
    flex: 1,
    gap: Spacing.half,
  },
  pressed: {
    opacity: 0.7,
  },
});
