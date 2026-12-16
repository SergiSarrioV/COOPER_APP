import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ViewProps } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { Entrance } from '@/components/entrance';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Motion, Radius, Spacing } from '@/constants/theme';
import type { Waterfall, WaterfallStep } from '@/core/finance';
import { useCurrency } from '@/hooks/use-currency';
import { useTheme } from '@/hooks/use-theme';
import { formatCentsAsCurrency } from '@/utils/money';

/** One floating bar springing to its position/size on data changes. */
function AnimatedFloatingBar({
  color,
  leftPercent,
  widthPercent,
}: {
  color: string;
  leftPercent: number;
  widthPercent: number;
}) {
  const left = useSharedValue(leftPercent);
  const width = useSharedValue(1);
  useEffect(() => {
    const config = { ...Motion.spring, reduceMotion: ReduceMotion.System };
    left.value = withSpring(leftPercent, config);
    width.value = withSpring(widthPercent, config);
  }, [leftPercent, widthPercent, left, width]);
  const animatedStyle = useAnimatedStyle(() => ({
    left: `${left.value}%`,
    width: `${width.value}%`,
  }));

  return <Animated.View style={[styles.bar, { backgroundColor: color }, animatedStyle]} />;
}

export type WaterfallChartProps = ViewProps & {
  waterfall: Waterfall;
};

/**
 * Horizontal waterfall of the month's balance evolution: income up, expense
 * categories down, balance as the total bar. Rows keep the labels readable on
 * phones and double as accessibility rows (kind is text, not color-only).
 */
export function WaterfallChart({ waterfall, style, ...rest }: WaterfallChartProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();

  const range = Math.max(1, waterfall.maxCents - waterfall.minCents);
  const toPercent = (cents: number) => ((cents - waterfall.minCents) / range) * 100;

  const stepLabel = (step: WaterfallStep) => {
    if (step.id === 'income') return t('dashboard.totals.income');
    if (step.id === 'remaining') return t('dashboard.totals.remaining');
    if (step.id === 'others') return t('dashboard.charts.others');
    return t(`finance.categories.${step.id}`);
  };
  const stepColor = (step: WaterfallStep) => {
    switch (step.kind) {
      case 'increase':
        return theme.accent;
      case 'decrease':
        return theme.danger;
      // Savings leave the month's pool but are a win — the link blue keeps
      // them visually apart from spending (design-system/MASTER.md).
      case 'saving':
        return theme.link;
      case 'total':
        return theme.text;
    }
  };

  return (
    <ThemedView type="backgroundElement" style={[styles.container, style]} {...rest}>
      {waterfall.steps.map((step, index) => {
        const label = stepLabel(step);
        const amount = formatCentsAsCurrency(step.deltaCents, i18n.language, currency);
        const low = Math.min(step.levelStartCents, step.levelEndCents);
        const high = Math.max(step.levelStartCents, step.levelEndCents);
        const left = toPercent(low);
        const width = Math.max(1, toPercent(high) - toPercent(low));

        return (
          <Entrance
            key={step.id}
            index={index}
            style={styles.row}
            accessible
            accessibilityLabel={t('dashboard.charts.a11y.waterfallStep', { label, amount })}>
            <ThemedText
              type="small"
              themeColor={step.kind === 'total' ? 'text' : 'textSecondary'}
              numberOfLines={1}
              style={styles.label}>
              {label}
            </ThemedText>
            <View style={styles.barArea}>
              <AnimatedFloatingBar
                color={stepColor(step)}
                leftPercent={left}
                widthPercent={width}
              />
            </View>
            <ThemedText
              type="small"
              themeColor={step.kind === 'total' ? 'text' : 'textSecondary'}
              style={styles.amount}>
              {amount}
            </ThemedText>
          </Entrance>
        );
      })}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.three,
    borderRadius: Radius.card,
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 20,
  },
  label: {
    width: 92,
  },
  barArea: {
    flex: 1,
    height: 12,
    justifyContent: 'center',
  },
  bar: {
    position: 'absolute',
    height: 12,
    borderRadius: Radius.pill,
  },
  amount: {
    fontVariant: ['tabular-nums'],
    minWidth: 76,
    textAlign: 'right',
  },
});
