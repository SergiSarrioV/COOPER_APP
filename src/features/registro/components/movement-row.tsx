import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { SAVING_WITHDRAWAL_CATEGORY_ID, type Movement } from '@/core/finance';
import { useCurrency } from '@/hooks/use-currency';
import { useTheme } from '@/hooks/use-theme';
import { formatISODate } from '@/utils/dates';
import { formatCentsAsCurrency } from '@/utils/money';

export type MovementRowProps = ViewProps & {
  movement: Movement;
  onPress: (movement: Movement) => void;
  /**
   * True when this expense's category is over its budget for the movement's
   * month (the Notion template's per-transaction budget validation).
   */
  overBudget?: boolean;
  /** Name of the linked Escalera debt; absent when unlinked (or the link
   * dangles — the row degrades to just its category). */
  debtName?: string;
};

/** One row of the log. Tapping it opens the movement in the edit form. */
export function MovementRow({
  movement,
  onPress,
  overBudget = false,
  debtName,
  style,
  ...rest
}: MovementRowProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();

  // A withdrawal brings money back into the available pool, so it reads '+'.
  const sign =
    movement.type === 'income' || movement.categoryId === SAVING_WITHDRAWAL_CATEGORY_ID
      ? '+'
      : '−';
  const amount = `${sign} ${formatCentsAsCurrency(movement.amountCents, i18n.language, currency)}`;
  const isPending = movement.status === 'pending';

  const detailParts = [
    t(`finance.categories.${movement.categoryId}`),
    formatISODate(movement.dateISO),
  ];
  if (debtName != null) {
    detailParts.push(debtName);
  }
  if (movement.recurringId != null) {
    detailParts.push(t('registro.status.recurring'));
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        t('registro.a11y.edit', { concept: movement.concept }),
        // The label overrides the children, so the core data of the row —
        // amount (with its sign) and detail — must be spoken too.
        amount,
        detailParts.join('. '),
        isPending ? t('registro.status.pending') : null,
        overBudget
          ? t('registro.a11y.overBudget', {
              category: t(`finance.categories.${movement.categoryId}`),
            })
          : null,
      ]
        .filter(Boolean)
        .join('. ')}
      onPress={() => onPress(movement)}
      style={({ pressed }) => pressed && styles.pressed}>
      <ThemedView type="backgroundElement" style={[styles.container, style]} {...rest}>
        <View style={styles.textColumn}>
          <View style={styles.titleRow}>
            <ThemedText type="smallBold" numberOfLines={1} style={styles.concept}>
              {movement.concept}
            </ThemedText>
            {isPending && (
              <View style={[styles.badge, { backgroundColor: theme.accentSoft }]}>
                <ThemedText type="small" themeColor="accentText">
                  {t('registro.status.pending')}
                </ThemedText>
              </View>
            )}
          </View>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {detailParts.join(' · ')}
          </ThemedText>
        </View>
        <ThemedText
          type="smallBold"
          themeColor={overBudget ? 'danger' : 'text'}
          style={styles.amount}>
          {overBudget ? '! ' : ''}
          {amount}
        </ThemedText>
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.card,
    minHeight: 44,
  },
  textColumn: {
    flex: 1,
    gap: Spacing.half,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  concept: {
    flexShrink: 1,
    minWidth: 0,
  },
  badge: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    flexShrink: 0,
  },
  amount: {
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
  pressed: {
    opacity: 0.7,
  },
});
