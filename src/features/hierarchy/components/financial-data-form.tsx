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
import { Radius, Spacing } from '@/constants/theme';
import type { DerivedProfile, FinancialSnapshot } from '@/core/hierarchy';
import { useCurrency } from '@/hooks/use-currency';
import { useTheme } from '@/hooks/use-theme';
import {
  formatCentsAsCurrency,
  formatCentsAsEditableAmount,
  parseAmountToCents,
} from '@/utils/money';

export type FinancialDataFormProps = ViewProps & {
  /** Snapshot being edited, or null when entering data for the first time. */
  initialSnapshot: FinancialSnapshot | null;
  /**
   * Measured salary/essential expenses. A field with a derived value can be
   * left EMPTY — empty means "use the measured one" — and its help caption
   * says which figure that is.
   */
  profile: DerivedProfile;
  onSave: (snapshot: FinancialSnapshot) => void;
  onCancel: () => void;
};

type AmountField = 'monthlySalary' | 'monthlyExpenses' | 'savings';

type FieldErrors = Partial<Record<AmountField, string>>;

/** Level-4 switch: measured from the closes, or forced by the user. */
type InvestsChoice = 'auto' | 'yes' | 'no';

const INVESTS_CHOICES: readonly InvestsChoice[] = ['auto', 'yes', 'no'];

export function FinancialDataForm({
  initialSnapshot,
  profile,
  onSave,
  onCancel,
  style,
  ...rest
}: FinancialDataFormProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();

  // A stored 0 (legacy saves predate the positivity checks) must round-trip
  // as '0', not '': an empty field now means "automatic", and showing one
  // would silently flip the stored 0 to auto on the next save.
  const [monthlySalaryText, setMonthlySalaryText] = useState(() =>
    initialSnapshot?.monthlySalaryCents === 0
      ? '0'
      : formatCentsAsEditableAmount(
          initialSnapshot?.monthlySalaryCents ?? undefined,
          i18n.language,
          currency,
        ),
  );
  const [monthlyExpensesText, setMonthlyExpensesText] = useState(() =>
    initialSnapshot?.monthlyExpensesCents === 0
      ? '0'
      : formatCentsAsEditableAmount(
          initialSnapshot?.monthlyExpensesCents ?? undefined,
          i18n.language,
          currency,
        ),
  );
  const [savingsText, setSavingsText] = useState(() =>
    formatCentsAsEditableAmount(initialSnapshot?.savingsCents, i18n.language, currency),
  );
  // A stored boolean is a manual choice that must survive the tri-state
  // (payroll contributions need the forced "yes"; "deliberately off" must
  // hold); only null — or a brand-new snapshot — starts on automatic.
  const [invests, setInvests] = useState<InvestsChoice>(() =>
    initialSnapshot?.investsMonthly == null ? 'auto' : initialSnapshot.investsMonthly ? 'yes' : 'no',
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [focusedField, setFocusedField] = useState<AmountField | null>(null);

  const handleSave = () => {
    const nextErrors: FieldErrors = {};

    // Optional field: empty means "not provided", never 0. A typed 0 is
    // rejected — it would round-trip as an empty field (0 formats to '')
    // under an "empty = automatic" caption and silently flip to auto on the
    // next save.
    const monthlySalaryCents =
      monthlySalaryText.trim() === '' ? null : parseAmountToCents(monthlySalaryText, currency);
    if (monthlySalaryText.trim() !== '' && monthlySalaryCents == null) {
      nextErrors.monthlySalary = t('hierarchy.form.errors.invalidAmount');
    } else if (monthlySalaryCents != null && monthlySalaryCents <= 0) {
      nextErrors.monthlySalary = t(
        profile.salaryCents != null
          ? 'hierarchy.form.errors.salaryPositiveAuto'
          : 'hierarchy.form.errors.salaryPositive',
      );
    }

    // Optional since the derived profile — but only when a measured value
    // exists to fall back on; a typed value must still be positive.
    const monthlyExpensesCents =
      monthlyExpensesText.trim() === '' ? null : parseAmountToCents(monthlyExpensesText, currency);
    if (monthlyExpensesText.trim() !== '' && monthlyExpensesCents == null) {
      nextErrors.monthlyExpenses = t('hierarchy.form.errors.invalidAmount');
    } else if (monthlyExpensesCents != null && monthlyExpensesCents <= 0) {
      nextErrors.monthlyExpenses = t(
        profile.essentialExpensesCents != null
          ? 'hierarchy.form.errors.expensesPositiveAuto'
          : 'hierarchy.form.errors.expensesPositive',
      );
    } else if (monthlyExpensesCents == null && profile.essentialExpensesCents == null) {
      nextErrors.monthlyExpenses = t('hierarchy.form.errors.expensesRequired');
    }

    const savingsCents = savingsText.trim() === '' ? 0 : parseAmountToCents(savingsText, currency);
    if (savingsCents == null) {
      nextErrors.savings = t('hierarchy.form.errors.invalidAmount');
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || savingsCents == null) {
      const firstErrorMessage =
        nextErrors.monthlySalary ?? nextErrors.monthlyExpenses ?? nextErrors.savings;
      if (firstErrorMessage != null) {
        AccessibilityInfo.announceForAccessibility(firstErrorMessage);
      }
      return;
    }

    // Move the savings anchor only when the baseline itself was edited:
    // re-anchoring on any save would silently drop the ledger savings
    // accumulated since the user last typed the balance.
    const now = new Date().toISOString();
    const savingsEdited =
      initialSnapshot == null || savingsCents !== initialSnapshot.savingsCents;
    onSave({
      monthlyExpensesCents,
      savingsCents,
      // Legacy scalars: the debts registry replaced them (they seeded the
      // scalar→list migration and are never read once the store exists).
      expensiveDebtCents: initialSnapshot?.expensiveDebtCents ?? 0,
      monthlySalaryCents,
      debtMonthlyPaymentCents: initialSnapshot?.debtMonthlyPaymentCents ?? null,
      investsMonthly: invests === 'auto' ? null : invests === 'yes',
      updatedAt: now,
      savingsAnchorAt: savingsEdited
        ? now
        : (initialSnapshot.savingsAnchorAt ?? initialSnapshot.updatedAt),
    });
  };

  // With a measured value available, the field's help flips to the auto
  // caption: it says the exact figure an empty field will use, and where it
  // comes from (median of closes vs the recurring nómina).
  const formatAmount = (cents: number) => formatCentsAsCurrency(cents, i18n.language, currency);
  const salaryHelp =
    profile.salaryCents == null
      ? undefined
      : profile.salarySource === 'recurring'
        ? t('hierarchy.form.monthlySalary.autoRecurring', {
            amount: formatAmount(profile.salaryCents),
          })
        : t('hierarchy.form.monthlySalary.autoCloses', {
            amount: formatAmount(profile.salaryCents),
            count: profile.salaryMonthCount,
          });
  const expensesHelp =
    profile.essentialExpensesCents == null
      ? undefined
      : t('hierarchy.form.monthlyExpenses.autoCloses', {
          amount: formatAmount(profile.essentialExpensesCents),
          count: profile.essentialMonthCount,
        });
  // On automatic the caption says what the measurement currently is (and on
  // how many closes it stands); a forced choice gets the generic help.
  const investsAutoCaption =
    profile.investsMonthly == null
      ? t('hierarchy.form.investsMonthly.autoUnknown')
      : t(
          profile.investsMonthly
            ? 'hierarchy.form.investsMonthly.autoYes'
            : 'hierarchy.form.investsMonthly.autoNo',
          { count: profile.investsMonthCount },
        );
  // Manual Sí/No needs no caption — the guide owns the methodology. Auto
  // keeps a one-liner so the measured meaning stays visible.
  const investsCaption = invests === 'auto' ? investsAutoCaption : undefined;

  const renderAmountField = (
    field: AmountField,
    value: string,
    onChangeText: (text: string) => void,
    placeholder?: string,
    /** Contextual caption only (e.g. auto figure). Static help stays in a11y. */
    caption?: string,
  ) => {
    const a11yHint = caption ?? t(`hierarchy.form.${field}.help`);
    return (
      <View style={styles.field}>
        <ThemedText type="smallBold">{t(`hierarchy.form.${field}.label`)}</ThemedText>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          keyboardType="decimal-pad"
          onFocus={() => setFocusedField(field)}
          onBlur={() => setFocusedField((prev) => (prev === field ? null : prev))}
          style={[
            styles.input,
            {
              color: theme.text,
              backgroundColor: theme.backgroundElement,
              borderColor:
                errors[field] != null
                  ? theme.danger
                  : focusedField === field
                    ? theme.accent
                    : theme.backgroundSelected,
            },
          ]}
          accessibilityLabel={t(`hierarchy.form.${field}.label`)}
          // Educational copy lives in the hint; screen readers hear it on focus.
          accessibilityHint={a11yHint}
          // Persist the error on the field itself so screen-reader users who
          // focus it later still hear why it is invalid (color is not enough).
          accessibilityValue={errors[field] != null ? { text: errors[field] } : undefined}
          placeholder={placeholder}
          placeholderTextColor={theme.textSecondary}
        />
        {caption != null && (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {caption}
          </ThemedText>
        )}
        {errors[field] != null && (
          <ThemedText type="small" themeColor="danger">
            {errors[field]}
          </ThemedText>
        )}
      </View>
    );
  };

  return (
    <ThemedView type="backgroundElement" style={[styles.container, style]} {...rest}>
      <ThemedText type="smallBold">{t('hierarchy.form.title')}</ThemedText>

      {renderAmountField(
        'monthlySalary',
        monthlySalaryText,
        setMonthlySalaryText,
        profile.salaryCents != null ? formatAmount(profile.salaryCents) : undefined,
        salaryHelp,
      )}
      {renderAmountField(
        'monthlyExpenses',
        monthlyExpensesText,
        setMonthlyExpensesText,
        profile.essentialExpensesCents != null
          ? formatAmount(profile.essentialExpensesCents)
          : undefined,
        expensesHelp,
      )}
      {renderAmountField('savings', savingsText, setSavingsText, '0')}

      <View style={styles.field}>
        <ThemedText type="smallBold">{t('hierarchy.form.investsMonthly.label')}</ThemedText>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t('hierarchy.form.investsMonthly.label')}
          accessibilityHint={t('hierarchy.form.investsMonthly.help')}
          style={styles.segmentRow}>
          {INVESTS_CHOICES.map((choice) => {
            const isSelected = invests === choice;
            return (
              <Pressable
                key={choice}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}
                // The measured meaning of "automatic" must travel with the
                // option itself, not only with the detached caption below.
                accessibilityHint={choice === 'auto' ? investsAutoCaption : undefined}
                onPress={() => setInvests(choice)}
                style={({ pressed }) => [
                  styles.segment,
                  // The card behind is backgroundElement: the unselected
                  // chip needs the next surface up or it disappears into it.
                  { backgroundColor: isSelected ? theme.accent : theme.backgroundSelected },
                  pressed && styles.pressed,
                ]}>
                <ThemedText
                  type="smallBold"
                  themeColor={isSelected ? 'onAccent' : 'text'}
                  numberOfLines={1}
                  adjustsFontSizeToFit>
                  {t(`hierarchy.form.investsMonthly.options.${choice}`)}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
        {investsCaption != null && (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {investsCaption}
          </ThemedText>
        )}
      </View>

      <View style={styles.buttonRow}>
        <Pressable
          onPress={onCancel}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.button,
            styles.secondaryButton,
            { borderColor: theme.backgroundSelected },
            pressed && styles.pressed,
          ]}>
          <ThemedText type="smallBold">{t('hierarchy.form.cancel')}</ThemedText>
        </Pressable>
        <Pressable
          onPress={handleSave}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: theme.accent },
            pressed && styles.pressed,
          ]}>
          <ThemedText type="smallBold" themeColor="onAccent">
            {t('hierarchy.form.save')}
          </ThemedText>
        </Pressable>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.card,
    alignSelf: 'stretch',
  },
  field: {
    gap: Spacing.one,
  },
  input: {
    borderWidth: 1,
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
    minHeight: 44,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.control,
    paddingVertical: Spacing.two,
    minHeight: 44,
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
