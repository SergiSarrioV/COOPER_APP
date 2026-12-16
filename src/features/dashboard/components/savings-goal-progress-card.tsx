import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ViewProps } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Motion, Radius, Spacing } from '@/constants/theme';
import { savingsGoalProgress, type ResolvedSalaryOrigin } from '@/core/hierarchy';
import { useCurrency } from '@/hooks/use-currency';
import { useTheme } from '@/hooks/use-theme';
import { formatCentsAsCurrency } from '@/utils/money';

export type SavingsGoalProgressCardProps = ViewProps & {
  /** Monthly savings goal in cents, or null when there is no salary yet. */
  goalCents: number | null;
  /** Net savings logged in the selected month, in cents (may be negative). */
  savedCents: number;
  /** Set when the goal's salary is NOT typed ('closes' / 'recurring' /
   * 'registered') — the card then states the origin. */
  salarySource?: ResolvedSalaryOrigin | null;
  /** Month label for the 'registered' caption ("nómina registrada de X"). */
  monthLabel?: string;
};

/**
 * Progress toward the monthly savings goal (20% of the salary, from the
 * ladder). The measure is the savings actually logged that month, net of
 * withdrawals — leftover money only counts once the monthly close converts
 * it. Without a salary it becomes a hint pointing at the ladder's data form.
 */
export function SavingsGoalProgressCard({
  goalCents,
  savedCents,
  salarySource,
  monthLabel,
  style,
  ...rest
}: SavingsGoalProgressCardProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();

  const progress = savingsGoalProgress(goalCents, savedCents);
  const percent = progress?.percent ?? 0;
  const reached = progress != null && percent >= 100;

  const fillPercent = useSharedValue(0);
  useEffect(() => {
    fillPercent.value = withSpring(Math.min(100, percent), {
      ...Motion.spring,
      reduceMotion: ReduceMotion.System,
    });
  }, [percent, fillPercent]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${fillPercent.value}%` }));

  if (progress == null || goalCents == null) {
    return (
      <ThemedView type="backgroundElement" style={[styles.container, style]} {...rest}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          {t('dashboard.savingsGoal.title')}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {t('dashboard.savingsGoal.noSalary')}
        </ThemedText>
      </ThemedView>
    );
  }

  const achieved = formatCentsAsCurrency(progress.achievedCents, i18n.language, currency);
  const goal = formatCentsAsCurrency(goalCents, i18n.language, currency);
  const sourceCaption =
    salarySource == null
      ? null
      : salarySource === 'registered'
        ? t('dashboard.savingsGoal.derivedRegistered', { month: monthLabel ?? '' })
        : t(
            salarySource === 'recurring'
              ? 'dashboard.savingsGoal.derivedRecurring'
              : 'dashboard.savingsGoal.derivedCloses',
          );

  return (
    <ThemedView
      type="backgroundElement"
      accessible
      accessibilityLabel={[
        `${t('dashboard.savingsGoal.title')}: ${t('dashboard.savingsGoal.percent', { percent })}`,
        t('dashboard.savingsGoal.detail', { achieved, goal }),
        reached ? t('dashboard.savingsGoal.reached') : null,
        t('dashboard.savingsGoal.caption'),
        sourceCaption,
      ]
        .filter(Boolean)
        .join('. ')}
      style={[styles.container, style]}
      {...rest}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        {t('dashboard.savingsGoal.title')}
      </ThemedText>

      <View style={styles.headline}>
        <ThemedText
          type="subtitle"
          numberOfLines={1}
          adjustsFontSizeToFit
          style={styles.percent}>
          {t('dashboard.savingsGoal.percent', { percent })}
        </ThemedText>
        {reached && (
          <ThemedText type="smallBold" themeColor="accentText">
            {t('dashboard.savingsGoal.reached')}
          </ThemedText>
        )}
      </View>

      <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
        <Animated.View style={[styles.fill, { backgroundColor: theme.accent }, fillStyle]} />
      </View>

      <ThemedText type="small" themeColor="textSecondary" style={styles.detail}>
        {t('dashboard.savingsGoal.detail', { achieved, goal })}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {t('dashboard.savingsGoal.caption')}
      </ThemedText>
      {sourceCaption != null && (
        <ThemedText type="small" themeColor="textSecondary">
          {sourceCaption}
        </ThemedText>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.three,
    borderRadius: Radius.card,
    gap: Spacing.one,
  },
  headline: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.two,
  },
  percent: {
    flexShrink: 1,
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 6,
    borderRadius: Radius.pill,
    overflow: 'hidden',
    alignSelf: 'stretch',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
  detail: {
    fontVariant: ['tabular-nums'],
  },
});
