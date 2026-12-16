import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { AnimatedMoneyText } from '@/components/animated-money-text';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useCurrency } from '@/hooks/use-currency';
import { useTheme } from '@/hooks/use-theme';
import { formatCentsAsCurrency } from '@/utils/money';

export type TotalsStripItem = {
  labelKey: 'income' | 'expense' | 'savings';
  amountCents: number;
};

export type TotalsStripProps = ViewProps & {
  items: TotalsStripItem[];
};

/** Compact multi-column totals in one bento — denser than peer TotalCards. */
export function TotalsStrip({ items, style, ...rest }: TotalsStripProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();

  return (
    <ThemedView type="backgroundElement" style={[styles.container, style]} {...rest}>
      {items.map((item, index) => {
        const amount = formatCentsAsCurrency(item.amountCents, i18n.language, currency);
        const label = t(`dashboard.totals.${item.labelKey}`);
        return (
          <View
            key={item.labelKey}
            accessible
            accessibilityLabel={`${label}: ${amount}`}
            style={[
              styles.cell,
              index > 0 && {
                borderLeftWidth: StyleSheet.hairlineWidth,
                borderLeftColor: theme.backgroundSelected,
              },
            ]}>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {label}
            </ThemedText>
            <AnimatedMoneyText
              amountCents={item.amountCents}
              type="smallBold"
              minimumFontScale={0.7}
              style={styles.amount}
            />
          </View>
        );
      })}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: Radius.card,
    paddingVertical: Spacing.two,
    overflow: 'hidden',
  },
  cell: {
    flex: 1,
    gap: Spacing.half,
    paddingHorizontal: Spacing.two,
    alignItems: 'center',
  },
  amount: {
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
});
