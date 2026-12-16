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
import type { MonthTotals } from '@/core/finance';
import { useCurrency } from '@/hooks/use-currency';
import { useTheme } from '@/hooks/use-theme';
import { formatMonthKey, formatMonthKeyShort } from '@/utils/dates';
import { formatCentsAsCurrency } from '@/utils/money';

const CHART_HEIGHT = 120;
const MIN_BAR_HEIGHT = 2;

/** One column springing to its height on mount and on data changes. */
function AnimatedColumn({ color, height }: { color: string; height: number }) {
  const animatedHeight = useSharedValue(MIN_BAR_HEIGHT);
  useEffect(() => {
    animatedHeight.value = withSpring(height, {
      ...Motion.spring,
      reduceMotion: ReduceMotion.System,
    });
  }, [height, animatedHeight]);
  const animatedStyle = useAnimatedStyle(() => ({ height: animatedHeight.value }));

  return <Animated.View style={[styles.bar, { backgroundColor: color }, animatedStyle]} />;
}

export type ColumnsChartProps = ViewProps & {
  /** Consecutive months, oldest first. */
  series: MonthTotals[];
};

/**
 * Income-vs-expense columns per month ("comparativos de columnas").
 * Pure Views — data is also exposed as per-month accessibility labels.
 */
export function ColumnsChart({ series, style, ...rest }: ColumnsChartProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();

  const maxCents = Math.max(1, ...series.flatMap((m) => [m.incomeCents, m.expenseCents]));
  const barHeight = (cents: number) =>
    cents <= 0 ? MIN_BAR_HEIGHT : Math.max(MIN_BAR_HEIGHT, (cents / maxCents) * CHART_HEIGHT);

  return (
    <ThemedView type="backgroundElement" style={[styles.container, style]} {...rest}>
      <View style={styles.chartRow}>
        {series.map((month) => (
          <View
            key={month.monthKey}
            style={styles.monthGroup}
            accessible
            accessibilityLabel={t('dashboard.charts.a11y.monthGroup', {
              month: formatMonthKey(month.monthKey, i18n.language),
              income: formatCentsAsCurrency(month.incomeCents, i18n.language, currency),
              expense: formatCentsAsCurrency(month.expenseCents, i18n.language, currency),
            })}>
            <View style={styles.bars}>
              <AnimatedColumn color={theme.accent} height={barHeight(month.incomeCents)} />
              <AnimatedColumn
                color={theme.textSecondary}
                height={barHeight(month.expenseCents)}
              />
            </View>
            <ThemedText type="small" themeColor="textSecondary" style={styles.monthLabel}>
              {formatMonthKeyShort(month.monthKey, i18n.language)}
            </ThemedText>
          </View>
        ))}
      </View>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.accent }]} />
          <ThemedText type="small" themeColor="textSecondary">
            {t('dashboard.totals.income')}
          </ThemedText>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.textSecondary }]} />
          <ThemedText type="small" themeColor="textSecondary">
            {t('dashboard.totals.expense')}
          </ThemedText>
        </View>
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
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  monthGroup: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.one,
  },
  bars: {
    // The tallest bar reaches exactly this height, so the month label below
    // never gets pushed out and the card's top padding is respected.
    height: CHART_HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.half,
  },
  bar: {
    width: 10,
    borderRadius: Radius.pill,
  },
  monthLabel: {
    textTransform: 'lowercase',
  },
  legend: {
    flexDirection: 'row',
    gap: Spacing.three,
    justifyContent: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: Radius.pill,
  },
});
