import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  Alert,
  Pressable,
  StyleSheet,
  Switch,
  TextInput,
  View,
  type ViewProps,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import type { Debt } from '@/core/debts';
import { newDebtId } from '@/data/debts-repository';
import { useCurrency } from '@/hooks/use-currency';
import { useTheme } from '@/hooks/use-theme';
import { formatCentsAsEditableAmount, parseAmountToCents } from '@/utils/money';

export type DebtFormProps = ViewProps & {
  /** Debt being edited, or null when adding a new one. */
  initialDebt: Debt | null;
  onSave: (debt: Debt) => void;
  onCancel: () => void;
  /** Only offered while editing an existing debt. */
  onDelete?: (id: string) => void;
};

type Field = 'name' | 'outstanding' | 'original' | 'payment' | 'due';

type FieldErrors = Partial<Record<Field, string>>;

/**
 * `''` → null (not provided); invalid → undefined. Accepts `6/2030`,
 * `06/2030`, `6-2030` and `2030-06` — deadline months are typed, never
 * picked, so the parse is deliberately forgiving about the common ways to
 * write one.
 */
function parseDueMonthInput(text: string): string | null | undefined {
  const trimmed = text.trim();
  if (trimmed === '') {
    return null;
  }
  const slash = /^(\d{1,2})\s*[/-]\s*(\d{4})$/.exec(trimmed);
  if (slash != null) {
    const month = Number(slash[1]);
    return month >= 1 && month <= 12 ? `${slash[2]}-${String(month).padStart(2, '0')}` : undefined;
  }
  const iso = /^(\d{4})-(\d{2})$/.exec(trimmed);
  if (iso != null) {
    const month = Number(iso[2]);
    return month >= 1 && month <= 12 ? trimmed : undefined;
  }
  return undefined;
}

/** The stored `YYYY-MM` back into the editable `M/YYYY` shape. */
function formatDueMonthEditable(dueMonthKey: string | null): string {
  if (dueMonthKey == null) {
    return '';
  }
  const [year, month] = dueMonthKey.split('-');
  return `${Number(month)}/${year}`;
}

/** Inline editor for one debt: amounts optional except the outstanding. */
export function DebtForm({ initialDebt, onSave, onCancel, onDelete, style, ...rest }: DebtFormProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();

  const [name, setName] = useState(initialDebt?.name ?? '');
  const [outstandingText, setOutstandingText] = useState(() =>
    // formatCentsAsEditableAmount collapses 0 to '' ("no value"); a saved
    // zero must re-edit as an explicit '0' or the debt could never be
    // saved, settled nor reopened again.
    initialDebt != null && initialDebt.outstandingCents === 0
      ? '0'
      : formatCentsAsEditableAmount(initialDebt?.outstandingCents, i18n.language, currency),
  );
  const [originalText, setOriginalText] = useState(() =>
    formatCentsAsEditableAmount(initialDebt?.originalCents ?? undefined, i18n.language, currency),
  );
  const [paymentText, setPaymentText] = useState(() =>
    formatCentsAsEditableAmount(initialDebt?.monthlyPaymentCents ?? undefined, i18n.language, currency),
  );
  const [dueText, setDueText] = useState(() => formatDueMonthEditable(initialDebt?.dueMonthKey ?? null));
  const [expensive, setExpensive] = useState(initialDebt?.expensive ?? true);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [focusedField, setFocusedField] = useState<Field | null>(null);

  const handleSave = (settled: boolean) => {
    const nextErrors: FieldErrors = {};

    const outstandingCents =
      outstandingText.trim() === '' ? null : parseAmountToCents(outstandingText, currency);
    if (outstandingCents == null) {
      nextErrors.outstanding = t(
        outstandingText.trim() === ''
          ? 'hierarchy.debts.form.errors.outstandingRequired'
          : 'hierarchy.form.errors.invalidAmount',
      );
    }

    // Optional fields: empty means "not provided", never 0.
    const originalCents = originalText.trim() === '' ? null : parseAmountToCents(originalText, currency);
    if (originalText.trim() !== '' && (originalCents == null || originalCents <= 0)) {
      nextErrors.original = t('hierarchy.form.errors.invalidAmount');
    }
    const monthlyPaymentCents =
      paymentText.trim() === '' ? null : parseAmountToCents(paymentText, currency);
    if (paymentText.trim() !== '' && (monthlyPaymentCents == null || monthlyPaymentCents <= 0)) {
      nextErrors.payment = t('hierarchy.form.errors.invalidAmount');
    }
    const dueMonthKey = parseDueMonthInput(dueText);
    if (dueMonthKey === undefined) {
      nextErrors.due = t('hierarchy.debts.form.errors.invalidMonth');
    }

    // Reopening a paid-off debt only makes sense with something left to pay.
    if (
      !settled &&
      initialDebt?.settled === true &&
      outstandingCents != null &&
      outstandingCents <= 0
    ) {
      nextErrors.outstanding = t('hierarchy.debts.form.errors.outstandingRequired');
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || outstandingCents == null || dueMonthKey === undefined) {
      const firstErrorMessage =
        nextErrors.outstanding ?? nextErrors.original ?? nextErrors.payment ?? nextErrors.due;
      if (firstErrorMessage != null) {
        AccessibilityInfo.announceForAccessibility(firstErrorMessage);
      }
      return;
    }

    onSave({
      id: initialDebt?.id ?? newDebtId(),
      name: name.trim(),
      outstandingCents,
      originalCents,
      monthlyPaymentCents,
      dueMonthKey,
      expensive,
      // Nothing left to pay IS a settled debt — an "active" 0 would render
      // meaningless rows and block the aggregate horizon.
      settled: settled || outstandingCents === 0,
      // Any edit refreshes the staleness signal.
      updatedAt: new Date().toISOString(),
    });
  };

  const confirmDelete = () => {
    if (initialDebt == null || onDelete == null) {
      return;
    }
    Alert.alert(
      t('hierarchy.debts.form.deleteTitle'),
      t('hierarchy.debts.form.deleteBody'),
      [
        { text: t('hierarchy.form.cancel'), style: 'cancel' },
        {
          text: t('hierarchy.debts.form.delete'),
          style: 'destructive',
          onPress: () => onDelete(initialDebt.id),
        },
      ],
    );
  };

  const inputStyle = (field: Field) => [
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
  ];

  const renderAmountField = (
    field: Exclude<Field, 'name'>,
    value: string,
    onChangeText: (text: string) => void,
    options: { keyboard?: 'decimal-pad' | 'numbers-and-punctuation'; placeholder?: string } = {},
  ) => (
    <View style={styles.field}>
      <ThemedText type="smallBold">{t(`hierarchy.debts.form.${field}.label`)}</ThemedText>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={options.keyboard ?? 'decimal-pad'}
        onFocus={() => setFocusedField(field)}
        onBlur={() => setFocusedField((prev) => (prev === field ? null : prev))}
        style={inputStyle(field)}
        accessibilityLabel={t(`hierarchy.debts.form.${field}.label`)}
        accessibilityHint={t(`hierarchy.debts.form.${field}.help`)}
        accessibilityValue={errors[field] != null ? { text: errors[field] } : undefined}
        placeholder={options.placeholder}
        placeholderTextColor={theme.textSecondary}
      />
      {errors[field] != null && (
        <ThemedText type="small" themeColor="danger">
          {errors[field]}
        </ThemedText>
      )}
    </View>
  );

  return (
    <ThemedView type="backgroundElement" style={[styles.container, style]} {...rest}>
      <ThemedText type="smallBold">
        {t(initialDebt == null ? 'hierarchy.debts.form.addTitle' : 'hierarchy.debts.form.editTitle')}
      </ThemedText>

      <View style={styles.field}>
        <ThemedText type="smallBold">{t('hierarchy.debts.form.name.label')}</ThemedText>
        <TextInput
          value={name}
          onChangeText={setName}
          onFocus={() => setFocusedField('name')}
          onBlur={() => setFocusedField((prev) => (prev === 'name' ? null : prev))}
          style={inputStyle('name')}
          accessibilityLabel={t('hierarchy.debts.form.name.label')}
          placeholder={t('hierarchy.debts.form.name.placeholder')}
          placeholderTextColor={theme.textSecondary}
        />
      </View>

      {renderAmountField('outstanding', outstandingText, setOutstandingText)}
      {renderAmountField('original', originalText, setOriginalText)}
      {renderAmountField('payment', paymentText, setPaymentText)}
      {renderAmountField('due', dueText, setDueText, {
        keyboard: 'numbers-and-punctuation',
        placeholder: t('hierarchy.debts.form.due.placeholder'),
      })}

      <View style={styles.switchRow}>
        <ThemedText type="smallBold" style={styles.switchLabel} numberOfLines={2}>
          {t('hierarchy.debts.form.expensive.label')}
        </ThemedText>
        <Switch
          value={expensive}
          onValueChange={setExpensive}
          accessibilityLabel={t('hierarchy.debts.form.expensive.label')}
          accessibilityHint={t('hierarchy.debts.form.expensive.help')}
        />
      </View>

      {initialDebt != null && (
        <Pressable
          accessibilityRole="button"
          onPress={() => handleSave(!initialDebt.settled)}
          style={({ pressed }) => [
            styles.secondaryButton,
            { borderColor: theme.backgroundSelected },
            pressed && styles.pressed,
          ]}>
          <ThemedText type="smallBold">
            {t(initialDebt.settled ? 'hierarchy.debts.form.reopen' : 'hierarchy.debts.form.settle')}
          </ThemedText>
        </Pressable>
      )}

      <View style={styles.actionsRow}>
        {initialDebt != null && onDelete != null && (
          <Pressable
            accessibilityRole="button"
            onPress={confirmDelete}
            style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
            <ThemedText type="smallBold" themeColor="danger">
              {t('hierarchy.debts.form.delete')}
            </ThemedText>
          </Pressable>
        )}
        <View style={styles.mainActions}>
          <Pressable
            accessibilityRole="button"
            onPress={onCancel}
            style={({ pressed }) => [
              styles.secondaryButton,
              { borderColor: theme.backgroundSelected },
              pressed && styles.pressed,
            ]}>
            <ThemedText type="smallBold">{t('hierarchy.form.cancel')}</ThemedText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => handleSave(initialDebt?.settled ?? false)}
            style={({ pressed }) => [
              styles.primaryButton,
              { backgroundColor: theme.accent },
              pressed && styles.pressed,
            ]}>
            <ThemedText type="smallBold" themeColor="onAccent">
              {t('hierarchy.form.save')}
            </ThemedText>
          </Pressable>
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  switchLabel: {
    flex: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  mainActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.two,
    flexGrow: 1,
  },
  primaryButton: {
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    minHeight: 44,
    justifyContent: 'center',
  },
  secondaryButton: {
    borderWidth: 1,
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.one,
  },
  pressed: {
    opacity: 0.7,
  },
});
