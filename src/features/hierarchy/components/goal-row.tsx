import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { monthKeyOf } from '@/core/finance';
import { goalPace, goalProgress, type Goal } from '@/core/goals';
import { useCurrency } from '@/hooks/use-currency';
import { useTheme } from '@/hooks/use-theme';
import { formatMonthKey, todayISO } from '@/utils/dates';
import { formatCentsAsCurrency } from '@/utils/money';

import { LevelProgressBar } from './level-progress-bar';

export type GoalRowProps = ViewProps & {
  goal: Goal;
  onEdit: (goal: Goal) => void;
  /** Archives a goal whose target is fully funded (never automatic). */
  onAchieve: (goal: Goal) => void;
};

/**
 * One active goal of the registry: name, funded bar, "assigned of target"
 * line, the suggested monthly pace when it has a deadline, and — once the
 * target is fully funded — a reached chip plus the explicit action to
 * archive it (a goal is never marked achieved on its own).
 */
export function GoalRow({ goal, onEdit, onAchieve, style, ...rest }: GoalRowProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();

  const { ratio, remainingCents } = goalProgress(goal);
  const reached = goal.targetCents > 0 && remainingCents <= 0;
  const assigned = formatCentsAsCurrency(Math.max(0, goal.assignedCents), i18n.language, currency);
  const target = formatCentsAsCurrency(goal.targetCents, i18n.language, currency);
  const amounts = t('hierarchy.personalGoals.progressOf', { assigned, target });

  const pace = goalPace(goal, monthKeyOf(todayISO()));
  const paceLine =
    goal.dueMonthKey != null && pace != null
      ? t('hierarchy.personalGoals.pace', {
          month: formatMonthKey(goal.dueMonthKey, i18n.language),
          amount: formatCentsAsCurrency(pace.neededMonthlyCents, i18n.language, currency),
        })
      : null;

  const a11yLabel = [
    goal.name,
    amounts,
    // The nested progressbar is flattened away by the composed label, so the
    // funded ratio must be spoken here.
    ratio != null && !reached
      ? t('hierarchy.personalGoals.fundedPercent', { percent: Math.round(ratio * 100) })
      : null,
    reached ? t('hierarchy.personalGoals.reachedChip') : null,
    paceLine,
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      accessibilityHint={t('hierarchy.personalGoals.editHint')}
      onPress={() => onEdit(goal)}
      style={({ pressed }) => pressed && styles.pressed}>
      <ThemedView type="backgroundElement" style={[styles.container, style]} {...rest}>
        <View style={styles.headerRow}>
          <ThemedText type="smallBold" numberOfLines={1} style={styles.name}>
            {goal.name}
          </ThemedText>
          {reached && (
            <View style={[styles.chip, { backgroundColor: theme.accentSoft }]}>
              <ThemedText type="small" themeColor="accentText">
                {t('hierarchy.personalGoals.reachedChip')}
              </ThemedText>
            </View>
          )}
        </View>

        <ThemedText type="small" themeColor="textSecondary" style={styles.amounts}>
          {amounts}
        </ThemedText>

        {ratio != null && <LevelProgressBar progress={ratio} levelName={goal.name} />}

        {paceLine != null && (
          <ThemedText type="small" themeColor="textSecondary">
            {paceLine}
          </ThemedText>
        )}

        {reached && (
          <Pressable
            accessibilityRole="button"
            onPress={() => onAchieve(goal)}
            style={({ pressed }) => [
              styles.achieveButton,
              { borderColor: theme.accent },
              pressed && styles.pressed,
            ]}>
            <ThemedText type="smallBold" themeColor="accentText">
              {t('hierarchy.personalGoals.markAchieved')}
            </ThemedText>
          </Pressable>
        )}
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.three,
    borderRadius: Radius.card,
    gap: Spacing.one,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  name: {
    flexShrink: 1,
  },
  chip: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
  },
  amounts: {
    fontVariant: ['tabular-nums'],
  },
  achieveButton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: Radius.control,
    paddingVertical: Spacing.two,
    minHeight: 44,
    marginTop: Spacing.one,
  },
  pressed: {
    opacity: 0.7,
  },
});
