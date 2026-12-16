import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ViewProps } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { AnimatedMoneyText } from '@/components/animated-money-text';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Motion, Radius, Spacing } from '@/constants/theme';
import type { BudgetUsage } from '@/core/finance';
import { useCurrency } from '@/hooks/use-currency';
import { useTheme } from '@/hooks/use-theme';
import { formatCentsAsCurrency } from '@/utils/money';

export type BudgetUsageCardProps = ViewProps & {
  usage: BudgetUsage;
};

/** Full-width "% of budget used" bar under the totals strip. */
export function BudgetUsageCard({ usage, style, ...rest }: BudgetUsageCardProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();

  const percent = usage.percent;
  const over = percent != null && percent > 100;

  const fillPercent = useSharedValue(0);
  useEffect(() => {
    fillPercent.value = withSpring(percent != null ? Math.min(100, percent) : 0, {
      ...Motion.spring,
      reduceMotion: ReduceMotion.System,
    });
  }, [percent, fillPercent]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${fillPercent.value}%` }));

  return (
    <ThemedView
      type="backgroundElement"
      accessible
      accessibilityLabel={
        percent != null
          ? `${t('dashboard.budgetUsed.title')}: ${t('dashboard.budgetUsed.percent', { percent })}`
          : t('dashboard.budgetUsed.none')
      }
      style={[styles.container, style]}
      {...rest}>
      <View style={styles.headerRow}>
        <ThemedText type="smallBold" themeColor="textSecondary" style={styles.title}>
          {t('dashboard.budgetUsed.title')}
        </ThemedText>
        {percent == null ? (
          <ThemedText type="small" themeColor="textSecondary">
            {t('dashboard.budgetUsed.none')}
          </ThemedText>
        ) : (
          <ThemedText
            type="smallBold"
            themeColor={over ? 'danger' : 'text'}
            style={styles.percent}>
            {t('dashboard.budgetUsed.percent', { percent })}
          </ThemedText>
        )}
      </View>

      {percent != null && (
        <>
          <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
            <Animated.View
              style={[
                styles.fill,
                { backgroundColor: over ? theme.danger : theme.accent },
                fillStyle,
              ]}
            />
          </View>
          <View style={styles.detailRow}>
            <AnimatedMoneyText
              amountCents={usage.spentCents}
              type="small"
              themeColor="textSecondary"
              style={styles.detail}
            />
            <ThemedText type="small" themeColor="textSecondary" style={styles.detail}>
              {' '}
              / {formatCentsAsCurrency(usage.budgetedCents, i18n.language, currency)}
            </ThemedText>
          </View>
        </>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.card,
    gap: Spacing.one,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  title: {
    flex: 1,
  },
  percent: {
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 8,
    borderRadius: Radius.pill,
    overflow: 'hidden',
    alignSelf: 'stretch',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  detail: {
    fontVariant: ['tabular-nums'],
  },
});
