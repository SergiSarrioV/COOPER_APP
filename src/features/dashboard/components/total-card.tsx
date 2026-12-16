import { useTranslation } from 'react-i18next';
import { StyleSheet, type ViewProps } from 'react-native';

import { AnimatedMoneyText } from '@/components/animated-money-text';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useCurrency } from '@/hooks/use-currency';
import { formatCentsAsCurrency } from '@/utils/money';

export type TotalCardProps = ViewProps & {
  /** i18n key under dashboard.totals. */
  labelKey: 'income' | 'expense' | 'balance' | 'savings' | 'remaining' | 'spent' | 'accumulated';
  amountCents: number;
  /** The hero card of the dashboard (accent surface, display number). */
  hero?: boolean;
  /** Informational line under the amount (the "≈ X kr" secondary currency);
   * null/undefined renders nothing. */
  subtitle?: string | null;
};

/** Bento indicator card: label + big rounded amount (counts on change). */
export function TotalCard({
  labelKey,
  amountCents,
  hero = false,
  subtitle,
  style,
  ...rest
}: TotalCardProps) {
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();

  const color: ThemeColor = hero ? 'onAccent' : 'text';
  // A11y uses the final cents immediately — the tick is visual only.
  const amount = formatCentsAsCurrency(amountCents, i18n.language, currency);
  const a11yLabel = `${t(`dashboard.totals.${labelKey}`)}: ${amount}${subtitle != null ? `. ${subtitle}` : ''}`;

  return (
    <ThemedView
      type={hero ? 'accent' : 'backgroundElement'}
      accessible
      accessibilityLabel={a11yLabel}
      style={[styles.container, style]}
      {...rest}>
      <ThemedText type="smallBold" themeColor={hero ? 'onAccent' : 'textSecondary'}>
        {t(`dashboard.totals.${labelKey}`)}
      </ThemedText>
      <AnimatedMoneyText
        amountCents={amountCents}
        type={hero ? 'display' : 'subtitle'}
        themeColor={color}
        style={styles.amount}
      />
      {subtitle != null && (
        <ThemedText
          type="small"
          themeColor={hero ? 'onAccent' : 'textSecondary'}
          numberOfLines={1}
          adjustsFontSizeToFit
          style={styles.amount}>
          {subtitle}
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
    flexGrow: 1,
    flexShrink: 1,
  },
  amount: {
    fontVariant: ['tabular-nums'],
  },
});
