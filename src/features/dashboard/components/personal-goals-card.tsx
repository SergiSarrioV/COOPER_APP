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
import { goalProgress, type GoalsSummary } from '@/core/goals';
import { useCurrency } from '@/hooks/use-currency';
import { useTheme } from '@/hooks/use-theme';
import { formatCentsAsCurrency } from '@/utils/money';

/** Most funded goals listed under the aggregate bar. */
const MINI_LIST_LIMIT = 3;

export type PersonalGoalsCardProps = ViewProps & {
  /** Aggregate of the Escalera's active goals (see `goalsSummary`). */
  summary: GoalsSummary;
};

/**
 * The pager's second card: the personal goals' combined funding (same math
 * as the ladder's level 5, plus the amounts) and the top goals with their
 * own mini bars. Without goals it points at the Escalera, where they are
 * created and managed.
 */
export function PersonalGoalsCard({ summary, style, ...rest }: PersonalGoalsCardProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();

  const percent = summary.ratio != null ? Math.round(summary.ratio * 100) : 0;

  const fillPercent = useSharedValue(0);
  useEffect(() => {
    fillPercent.value = withSpring(Math.min(100, percent), {
      ...Motion.spring,
      reduceMotion: ReduceMotion.System,
    });
  }, [percent, fillPercent]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${fillPercent.value}%` }));

  if (summary.ratio == null) {
    return (
      <ThemedView type="backgroundElement" style={[styles.container, style]} {...rest}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          {t('dashboard.goalsCard.title')}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {t('dashboard.goalsCard.empty')}
        </ThemedText>
      </ThemedView>
    );
  }

  const covered = formatCentsAsCurrency(summary.coveredCents, i18n.language, currency);
  const target = formatCentsAsCurrency(summary.targetCents, i18n.language, currency);
  const listed = summary.goals.slice(0, MINI_LIST_LIMIT);
  const restCount = summary.goals.length - listed.length;

  return (
    <ThemedView
      type="backgroundElement"
      accessible
      accessibilityLabel={[
        `${t('dashboard.goalsCard.title')}: ${t('dashboard.goalsCard.percent', { percent })}`,
        t('dashboard.goalsCard.detail', { covered, target }),
        ...listed.map((goal) =>
          t('dashboard.goalsCard.a11yGoal', {
            goal: goal.name,
            percent: Math.round((goalProgress(goal).ratio ?? 0) * 100),
          }),
        ),
        restCount > 0 ? t('dashboard.goalsCard.more', { count: restCount }) : null,
      ]
        .filter(Boolean)
        .join('. ')}
      style={[styles.container, style]}
      {...rest}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        {t('dashboard.goalsCard.title')}
      </ThemedText>

      <ThemedText type="subtitle" numberOfLines={1} adjustsFontSizeToFit style={styles.percent}>
        {t('dashboard.goalsCard.percent', { percent })}
      </ThemedText>

      <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
        <Animated.View style={[styles.fill, { backgroundColor: theme.accent }, fillStyle]} />
      </View>

      <ThemedText type="small" themeColor="textSecondary" style={styles.detail}>
        {t('dashboard.goalsCard.detail', { covered, target })}
      </ThemedText>

      <View style={styles.list}>
        {listed.map((goal) => {
          const goalPercent = Math.round((goalProgress(goal).ratio ?? 0) * 100);
          return (
            <View key={goal.id} style={styles.goalRow}>
              <ThemedText type="small" numberOfLines={1} style={styles.goalName}>
                {goal.name}
              </ThemedText>
              <View style={[styles.miniTrack, { backgroundColor: theme.backgroundSelected }]}>
                <View
                  style={[
                    styles.fill,
                    { backgroundColor: theme.accent, width: `${Math.min(100, goalPercent)}%` },
                  ]}
                />
              </View>
              <ThemedText type="small" themeColor="textSecondary" style={styles.goalPercent}>
                {t('dashboard.goalsCard.percent', { percent: goalPercent })}
              </ThemedText>
            </View>
          );
        })}
        {restCount > 0 && (
          <ThemedText type="small" themeColor="textSecondary">
            {t('dashboard.goalsCard.more', { count: restCount })}
          </ThemedText>
        )}
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.three,
    borderRadius: Radius.card,
    gap: Spacing.one,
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
  list: {
    gap: Spacing.one,
    marginTop: Spacing.one,
  },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  goalName: {
    flex: 1,
  },
  miniTrack: {
    flex: 1,
    height: 4,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  goalPercent: {
    minWidth: 44,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
});
