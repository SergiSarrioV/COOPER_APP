import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { SAVINGS_GOAL_RATE, savingsGoalForSalary } from '@/core/hierarchy';
import { useCurrency } from '@/hooks/use-currency';
import { formatCentsAsCurrency } from '@/utils/money';

export type SavingsGoalCardProps = ViewProps & {
  /** Net monthly salary in cents, or null when the user has not provided it. */
  monthlySalaryCents: number | null;
};

const PERIODS = ['monthly', 'quarterly', 'halfYearly', 'yearly'] as const;

/**
 * Salary-based savings targets (20% rule): one cell per horizon — month,
 * quarter, half year, year. Without a salary it becomes a hint pointing at
 * the data form.
 */
export function SavingsGoalCard({ monthlySalaryCents, style, ...rest }: SavingsGoalCardProps) {
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();

  const goal = savingsGoalForSalary(monthlySalaryCents);

  if (goal == null) {
    return (
      <ThemedView type="backgroundElement" style={[styles.container, style]} {...rest}>
        <ThemedText type="small" themeColor="textSecondary">
          {t('hierarchy.savingsGoal.noSalary')}
        </ThemedText>
      </ThemedView>
    );
  }

  const amounts = {
    monthly: goal.monthlyCents,
    quarterly: goal.quarterlyCents,
    halfYearly: goal.halfYearlyCents,
    yearly: goal.yearlyCents,
  };

  return (
    <ThemedView type="backgroundElement" style={[styles.container, style]} {...rest}>
      <ThemedText type="small" themeColor="textSecondary">
        {t('hierarchy.savingsGoal.caption', { percent: Math.round(SAVINGS_GOAL_RATE * 100) })}
      </ThemedText>

      <View style={styles.grid}>
        {PERIODS.map((period) => {
          const amount = formatCentsAsCurrency(amounts[period], i18n.language, currency);
          return (
            <ThemedView
              key={period}
              type="background"
              accessible
              accessibilityLabel={`${t(`hierarchy.savingsGoal.${period}`)}: ${amount}`}
              style={styles.cell}>
              <ThemedText type="smallBold" themeColor="textSecondary">
                {t(`hierarchy.savingsGoal.${period}`)}
              </ThemedText>
              <ThemedText
                type="smallBold"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={styles.amount}>
                {amount}
              </ThemedText>
            </ThemedView>
          );
        })}
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.three,
    borderRadius: Radius.card,
    gap: Spacing.two,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  cell: {
    // Two columns: grow from just under half so the gap always fits.
    flexBasis: '45%',
    flexGrow: 1,
    borderRadius: Radius.control,
    padding: Spacing.two,
    gap: Spacing.half,
  },
  amount: {
    fontSize: 18,
    lineHeight: 24,
    fontVariant: ['tabular-nums'],
  },
});
