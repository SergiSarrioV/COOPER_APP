import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View, type ViewProps } from 'react-native';

import { AnimatedMoneyText } from '@/components/animated-money-text';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import type { AccumulatedPoint, MonthTotals } from '@/core/finance';
import { useCurrency } from '@/hooks/use-currency';
import { formatMonthKey } from '@/utils/dates';
import { formatCentsAsCurrency } from '@/utils/money';

export type MonthGalleryProps = ViewProps & {
  /** Months oldest-first (rendered most recent first). */
  series: MonthTotals[];
  /** Running accumulated balance per month, aligned to `series` by monthKey. */
  accumulated?: readonly AccumulatedPoint[];
  selected: string;
  onSelect: (monthKey: string) => void;
};

/**
 * The Notion template's "Resumen Mensual" gallery: one card per month with
 * its remaining money and totals. Tapping a card selects that month.
 */
export function MonthGallery({
  series,
  accumulated,
  selected,
  onSelect,
  style,
  ...rest
}: MonthGalleryProps) {
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();

  const months = [...series].reverse();
  const accumulatedByMonth = new Map(
    (accumulated ?? []).map((point) => [point.monthKey, point.balanceCents]),
  );

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
      style={style}
      {...rest}>
      {months.map((month) => {
        const isSelected = month.monthKey === selected;
        const label = formatMonthKey(month.monthKey, i18n.language);
        const accumulatedCents = accumulatedByMonth.get(month.monthKey);
        return (
          <Pressable
            key={month.monthKey}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={t('dashboard.a11y.monthCard', { month: label })}
            onPress={() => onSelect(month.monthKey)}
            style={({ pressed }) => pressed && styles.pressed}>
            <ThemedView
              type={isSelected ? 'accent' : 'backgroundElement'}
              style={styles.card}>
              <ThemedText
                type="smallBold"
                themeColor={isSelected ? 'onAccent' : 'textSecondary'}
                numberOfLines={1}>
                {label}
              </ThemedText>
              <AnimatedMoneyText
                amountCents={month.remainingCents}
                type="subtitle"
                themeColor={isSelected ? 'onAccent' : 'text'}
                style={styles.remaining}
              />
              <ThemedText
                type="small"
                themeColor={isSelected ? 'onAccent' : 'textSecondary'}
                numberOfLines={1}>
                {t('dashboard.totals.remaining')}
              </ThemedText>
              <View style={styles.detailRow}>
                <ThemedText
                  type="small"
                  themeColor={isSelected ? 'onAccent' : 'textSecondary'}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={styles.detail}>
                  + {formatCentsAsCurrency(month.incomeCents, i18n.language, currency)}
                </ThemedText>
                <ThemedText
                  type="small"
                  themeColor={isSelected ? 'onAccent' : 'textSecondary'}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={styles.detail}>
                  − {formatCentsAsCurrency(month.expenseCents + month.savingsCents, i18n.language, currency)}
                </ThemedText>
              </View>
              {accumulatedCents != null && (
                <ThemedText
                  type="small"
                  themeColor={isSelected ? 'onAccent' : 'textSecondary'}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={styles.accumulated}>
                  {t('dashboard.accumulated.galleryLine', {
                    amount: formatCentsAsCurrency(accumulatedCents, i18n.language, currency),
                  })}
                </ThemedText>
              )}
            </ThemedView>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: Spacing.two,
  },
  card: {
    width: 180,
    padding: Spacing.three,
    borderRadius: Radius.card,
    gap: Spacing.half,
  },
  remaining: {
    fontVariant: ['tabular-nums'],
  },
  detailRow: {
    flexDirection: 'row',
    // Long amounts wrap onto a second line instead of clipping at the card
    // edge; a single amount wider than the card shrinks its font to fit.
    flexWrap: 'wrap',
    columnGap: Spacing.two,
    rowGap: Spacing.half,
    marginTop: Spacing.one,
  },
  detail: {
    flexShrink: 1,
    fontVariant: ['tabular-nums'],
  },
  accumulated: {
    marginTop: Spacing.one,
    fontVariant: ['tabular-nums'],
  },
  pressed: {
    opacity: 0.7,
  },
});
