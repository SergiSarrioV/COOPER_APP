import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type ViewProps,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import type { MonthClose, MonthSummary } from '@/core/finance';
import { useCurrency } from '@/hooks/use-currency';
import { useTheme } from '@/hooks/use-theme';
import { formatISODate, formatMonthKey } from '@/utils/dates';
import {
  formatCentsAsCurrency,
  formatCentsAsEditableAmount,
  parseAmountToCents,
} from '@/utils/money';

export type MonthlyCheckProps = ViewProps & {
  summary: MonthSummary;
  /** Close record of the month, or null while it is still open. */
  close: MonthClose | null;
  /** True when the month is over (the closing controls only show then). */
  closable: boolean;
  /** Closes the month; a positive amount is set aside as a saving movement. */
  onCloseMonth: (setAsideCents: number, concept: string) => Promise<void>;
  /** True when the day-1 reminder is already on (hides the offer). */
  reminderEnabled: boolean;
  /** Asks for the permission and schedules the day-1 reminder; false = denied. */
  onEnableReminder: () => Promise<boolean>;
  /** Active debts not updated for a month or more; 0 hides the row. */
  staleDebtCount?: number;
};

/**
 * The Notion template's "Check Mensual", grown into the closing ritual:
 * review pending movements, over-budget categories and the money left —
 * then, once the month is over, close it and decide how much of the
 * leftover to set aside as savings. Converting leftover into savings is
 * always an explicit user decision, never automatic.
 */
export function MonthlyCheck({
  summary,
  close,
  closable,
  onCloseMonth,
  reminderEnabled,
  onEnableReminder,
  staleDebtCount = 0,
  style,
  ...rest
}: MonthlyCheckProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();

  const leftoverCents = Math.max(0, summary.remainingCents);
  const [amountText, setAmountText] = useState(() =>
    leftoverCents > 0 ? formatCentsAsEditableAmount(leftoverCents, i18n.language, currency) : '',
  );
  const [amountError, setAmountError] = useState(false);
  const [closing, setClosing] = useState(false);

  const [reminderDenied, setReminderDenied] = useState(false);
  const [reminderBusy, setReminderBusy] = useState(false);

  const pendingOk = summary.pending.count === 0;
  const budgetOk = summary.overBudgetCategoryIds.length === 0;

  const rows: { key: string; ok: boolean; text: string }[] = [
    {
      key: 'pending',
      ok: pendingOk,
      text: pendingOk
        ? t('dashboard.check.pendingNone')
        : t('dashboard.check.pending', {
            count: summary.pending.count,
            amount: formatCentsAsCurrency(summary.pending.amountCents, i18n.language, currency),
          }),
    },
    {
      key: 'budget',
      ok: budgetOk,
      text: budgetOk
        ? t('dashboard.check.overBudgetNone')
        : t('dashboard.check.overBudget', { count: summary.overBudgetCategoryIds.length }),
    },
    {
      key: 'remaining',
      ok: summary.remainingCents >= 0,
      text: `${t('dashboard.totals.remaining')}: ${formatCentsAsCurrency(summary.remainingCents, i18n.language, currency)}`,
    },
  ];
  // Only an alert, never a "todo ok" row: debt-free users see nothing here.
  if (staleDebtCount > 0) {
    rows.push({
      key: 'debts',
      ok: false,
      text: t('dashboard.check.staleDebts', { count: staleDebtCount }),
    });
  }

  const closeWith = async (setAsideCents: number) => {
    setClosing(true);
    try {
      await onCloseMonth(
        setAsideCents,
        t('dashboard.check.closeConcept', {
          month: formatMonthKey(summary.monthKey, i18n.language),
        }),
      );
    } finally {
      setClosing(false);
    }
  };

  const handleSetAside = () => {
    const cents = parseAmountToCents(amountText, currency);
    if (cents == null || cents <= 0) {
      setAmountError(true);
      AccessibilityInfo.announceForAccessibility(t('dashboard.check.amountError'));
      return;
    }
    setAmountError(false);
    void closeWith(cents);
  };

  return (
    <ThemedView type="backgroundElement" style={[styles.container, style]} {...rest}>
      {rows.map((row) => {
        const color: ThemeColor = row.ok ? 'textSecondary' : 'danger';
        return (
          <View key={row.key} style={styles.row} accessible accessibilityLabel={row.text}>
            <ThemedText type="smallBold" themeColor={color} style={styles.mark}>
              {row.ok ? '✓' : '!'}
            </ThemedText>
            <ThemedText type="small" themeColor={row.ok ? 'text' : 'danger'} style={styles.text}>
              {row.text}
            </ThemedText>
          </View>
        );
      })}

      {close != null && (
        <View style={[styles.closedBox, { borderTopColor: theme.backgroundSelected }]}>
          <ThemedText type="smallBold" themeColor="accentText">
            {t('dashboard.check.closedOn', {
              date: formatISODate(close.closedAt.slice(0, 10)),
            })}
          </ThemedText>
          {close.savedCents > 0 && (
            <ThemedText type="small" themeColor="textSecondary">
              {t('dashboard.check.closedSaved', {
                amount: formatCentsAsCurrency(close.savedCents, i18n.language, currency),
              })}
            </ThemedText>
          )}

          {/* The in-context offer: the permission prompt only ever follows a
              completed close, never the app start. */}
          {!reminderEnabled && (
            <>
              <ThemedText type="small" themeColor="textSecondary">
                {t('dashboard.check.reminderPrompt')}
              </ThemedText>
              {reminderDenied && (
                <ThemedText type="small" themeColor="danger">
                  {t('dashboard.check.reminderDenied')}
                </ThemedText>
              )}
              <View style={styles.buttonRow}>
                <Pressable
                  onPress={() => {
                    setReminderBusy(true);
                    onEnableReminder()
                      .then((granted) => setReminderDenied(!granted))
                      .finally(() => setReminderBusy(false));
                  }}
                  disabled={reminderBusy}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.button,
                    styles.secondaryButton,
                    { borderColor: theme.backgroundSelected },
                    (pressed || reminderBusy) && styles.pressed,
                  ]}>
                  <ThemedText type="smallBold">{t('dashboard.check.reminderCta')}</ThemedText>
                </Pressable>
              </View>
            </>
          )}
        </View>
      )}

      {close == null && closable && (
        <View style={[styles.closedBox, { borderTopColor: theme.backgroundSelected }]}>
          {leftoverCents > 0 ? (
            <>
              <ThemedText type="small" style={styles.text}>
                {t('dashboard.check.leftoverPrompt', {
                  amount: formatCentsAsCurrency(leftoverCents, i18n.language, currency),
                })}
              </ThemedText>
              <TextInput
                value={amountText}
                onChangeText={(next) => {
                  setAmountText(next);
                  setAmountError(false);
                }}
                keyboardType="decimal-pad"
                editable={!closing}
                accessibilityLabel={t('dashboard.check.amountLabel')}
                accessibilityValue={
                  amountError ? { text: t('dashboard.check.amountError') } : undefined
                }
                style={[
                  styles.input,
                  {
                    color: theme.text,
                    backgroundColor: theme.background,
                    borderColor: amountError ? theme.danger : theme.backgroundSelected,
                  },
                ]}
                placeholder="0"
                placeholderTextColor={theme.textSecondary}
              />
              {amountError && (
                <ThemedText type="small" themeColor="danger">
                  {t('dashboard.check.amountError')}
                </ThemedText>
              )}
              <View style={styles.buttonRow}>
                <Pressable
                  onPress={() => void closeWith(0)}
                  disabled={closing}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.button,
                    styles.secondaryButton,
                    { borderColor: theme.backgroundSelected },
                    (pressed || closing) && styles.pressed,
                  ]}>
                  <ThemedText type="smallBold">{t('dashboard.check.closeWithout')}</ThemedText>
                </Pressable>
                <Pressable
                  onPress={handleSetAside}
                  disabled={closing}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.button,
                    { backgroundColor: theme.accent },
                    (pressed || closing) && styles.pressed,
                  ]}>
                  <ThemedText type="smallBold" themeColor="onAccent">
                    {t('dashboard.check.setAsideAndClose')}
                  </ThemedText>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <ThemedText type="small" style={styles.text}>
                {t('dashboard.check.noLeftover')}
              </ThemedText>
              {summary.remainingCents < 0 && (
                <ThemedText type="small" themeColor="textSecondary">
                  {t('dashboard.check.negativeHint')}
                </ThemedText>
              )}
              <View style={styles.buttonRow}>
                <Pressable
                  onPress={() => void closeWith(0)}
                  disabled={closing}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.button,
                    { backgroundColor: theme.accent },
                    (pressed || closing) && styles.pressed,
                  ]}>
                  <ThemedText type="smallBold" themeColor="onAccent">
                    {t('dashboard.check.closeMonth')}
                  </ThemedText>
                </Pressable>
              </View>
            </>
          )}
        </View>
      )}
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
  mark: {
    width: 16,
    textAlign: 'center',
  },
  text: {
    flex: 1,
  },
  closedBox: {
    borderTopWidth: 1,
    paddingTop: Spacing.two,
    gap: Spacing.two,
  },
  input: {
    borderWidth: 1,
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
    minHeight: 44,
    fontVariant: ['tabular-nums'],
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.two,
  },
  button: {
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButton: {
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  pressed: {
    opacity: 0.7,
  },
});
