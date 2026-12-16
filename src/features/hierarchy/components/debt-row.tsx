import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { debtProgress, monthsSinceUpdate, type Debt } from '@/core/debts';
import { monthKeyOf } from '@/core/finance';
import { projectDebtPayoff } from '@/core/hierarchy';
import { useCurrency } from '@/hooks/use-currency';
import { useTheme } from '@/hooks/use-theme';
import { formatMonthKey, todayISO } from '@/utils/dates';
import { formatCentsAsCurrency } from '@/utils/money';

import { LevelProgressBar } from './level-progress-bar';

export type DebtRowProps = ViewProps & {
  debt: Debt;
  /** Paid Registro expenses linked to this debt since its outstanding was
   * last typed — the figure to have in front when updating it. 0 hides it. */
  paidSinceUpdateCents?: number;
  onEdit: (debt: Debt) => void;
};

/**
 * One debt of the registry: name, outstanding, expensive/settled chip, the
 * paid ratio when the original total is known (per-debt ratios are honest
 * even when the level's aggregate is not), its individual payoff or
 * deadline, and a staleness caption — a typed outstanding ages every month
 * the user keeps paying outside the app.
 */
export function DebtRow({ debt, paidSinceUpdateCents = 0, onEdit, style, ...rest }: DebtRowProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();

  const name = debt.name !== '' ? debt.name : t('hierarchy.debts.unnamed');
  const progress = debtProgress(debt);
  const outstanding = formatCentsAsCurrency(debt.outstandingCents, i18n.language, currency);
  const staleMonths = debt.settled ? 0 : monthsSinceUpdate(debt, todayISO());
  // Registro payments linked since the outstanding was typed: the figure to
  // have in front when refreshing it. Settled debts have nothing to update.
  const paidSince =
    !debt.settled && paidSinceUpdateCents > 0
      ? t('hierarchy.debts.paidSince', {
          amount: formatCentsAsCurrency(paidSinceUpdateCents, i18n.language, currency),
        })
      : null;
  const projection = debt.settled
    ? null
    : projectDebtPayoff(debt.outstandingCents, debt.monthlyPaymentCents, monthKeyOf(todayISO()));
  const horizon =
    projection != null
      ? t('hierarchy.debts.rowPayoff', {
          month: formatMonthKey(projection.payoffMonthKey, i18n.language),
        })
      : debt.dueMonthKey != null
        ? t('hierarchy.debts.due', { month: formatMonthKey(debt.dueMonthKey, i18n.language) })
        : null;

  const a11yLabel = [
    name,
    debt.settled
      ? t('hierarchy.debts.settledChip')
      : `${t('hierarchy.debts.pending')}: ${outstanding}`,
    debt.expensive && !debt.settled ? t('hierarchy.debts.expensiveChip') : null,
    // The nested progressbar is flattened away by the composed label, so the
    // paid ratio must be spoken here.
    progress != null && !debt.settled
      ? t('hierarchy.debts.paidPercent', { percent: Math.round(progress * 100) })
      : null,
    horizon,
    paidSince,
    staleMonths >= 1 ? t('hierarchy.debts.stale', { count: staleMonths }) : null,
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      accessibilityHint={t('hierarchy.debts.editHint')}
      onPress={() => onEdit(debt)}
      style={({ pressed }) => pressed && styles.pressed}>
      <ThemedView type="backgroundElement" style={[styles.container, style]} {...rest}>
        <View style={styles.headerRow}>
          <ThemedText type="smallBold" numberOfLines={1} style={styles.name}>
            {name}
          </ThemedText>
          {debt.settled ? (
            <View style={[styles.chip, { backgroundColor: theme.backgroundSelected }]}>
              <ThemedText type="small" themeColor="textSecondary">
                {t('hierarchy.debts.settledChip')}
              </ThemedText>
            </View>
          ) : (
            debt.expensive && (
              <View style={[styles.chip, { backgroundColor: theme.accentSoft }]}>
                <ThemedText type="small">{t('hierarchy.debts.expensiveChip')}</ThemedText>
              </View>
            )
          )}
        </View>

        {!debt.settled && (
          <ThemedText type="subtitle" numberOfLines={1} adjustsFontSizeToFit style={styles.amount}>
            {outstanding}
          </ThemedText>
        )}

        {progress != null && <LevelProgressBar progress={progress} levelName={name} />}

        {(horizon != null || paidSince != null || staleMonths >= 1) && (
          <View style={styles.captions}>
            {horizon != null && (
              <ThemedText type="small" themeColor="textSecondary">
                {horizon}
              </ThemedText>
            )}
            {paidSince != null && (
              <ThemedText type="small" themeColor="accentText">
                {paidSince}
              </ThemedText>
            )}
            {staleMonths >= 1 && (
              <ThemedText type="small" themeColor={staleMonths >= 2 ? 'danger' : 'textSecondary'}>
                {t('hierarchy.debts.stale', { count: staleMonths })}
              </ThemedText>
            )}
          </View>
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
  amount: {
    fontVariant: ['tabular-nums'],
  },
  captions: {
    gap: Spacing.half,
  },
  pressed: {
    opacity: 0.7,
  },
});
