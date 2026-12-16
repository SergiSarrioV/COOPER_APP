import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ChartPalette, Radius, Spacing } from '@/constants/theme';
import type { ExpenseShare } from '@/core/finance';
import { useCurrency } from '@/hooks/use-currency';
import { useTheme } from '@/hooks/use-theme';
import { formatCentsAsCurrency } from '@/utils/money';

export type ExpenseShareChartProps = ViewProps & {
  shares: ExpenseShare[];
};

/**
 * Expense distribution by category — the Notion template's donut, translated
 * to a segmented proportion bar (our Moonbeam-style reference; no SVG deps).
 * Color never carries meaning alone: every slice has a labeled legend row.
 */
export function ExpenseShareChart({ shares, style, ...rest }: ExpenseShareChartProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();

  const sliceColor = (index: number, id: string) =>
    id === 'others' ? theme.textSecondary : ChartPalette[index % ChartPalette.length];
  const sliceLabel = (id: string) =>
    id === 'others' ? t('dashboard.charts.others') : t(`finance.categories.${id}`);

  return (
    <ThemedView type="backgroundElement" style={[styles.container, style]} {...rest}>
      <View style={styles.bar}>
        {shares.map((share, index) => (
          <View
            key={share.id}
            style={{
              flex: Math.max(1, share.percent),
              backgroundColor: sliceColor(index, share.id),
            }}
          />
        ))}
      </View>

      <View style={styles.legend}>
        {shares.map((share, index) => (
          <View
            key={share.id}
            style={styles.legendRow}
            accessible
            accessibilityLabel={t('dashboard.charts.a11y.expenseShare', {
              category: sliceLabel(share.id),
              percent: share.percent,
            })}>
            <View style={[styles.legendDot, { backgroundColor: sliceColor(index, share.id) }]} />
            <ThemedText type="small" style={styles.legendLabel} numberOfLines={1}>
              {sliceLabel(share.id)}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.legendAmount}>
              {formatCentsAsCurrency(share.amountCents, i18n.language, currency)} · {share.percent} %
            </ThemedText>
          </View>
        ))}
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
  bar: {
    flexDirection: 'row',
    height: 14,
    borderRadius: Radius.pill,
    overflow: 'hidden',
    // Background shows through the gaps so adjacent slices stay separable
    // without relying on hue alone.
    gap: Spacing.half,
  },
  legend: {
    gap: Spacing.one,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 20,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: Radius.pill,
  },
  legendLabel: {
    flex: 1,
  },
  legendAmount: {
    fontVariant: ['tabular-nums'],
  },
});
