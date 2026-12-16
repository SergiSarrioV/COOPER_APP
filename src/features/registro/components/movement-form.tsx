import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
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
import {
  categoriesOfType,
  monthKeyOf,
  DEBT_EXPENSE_CATEGORY_ID,
  type Movement,
  type MovementType,
} from '@/core/finance';
import { useCurrency } from '@/hooks/use-currency';
import { useTheme } from '@/hooks/use-theme';
import {
  dateInputExample,
  formatISODate,
  maskDateInput,
  parseDateInput,
  todayISO,
} from '@/utils/dates';
import { formatCentsAsEditableAmount, parseAmountToCents } from '@/utils/money';
import { type QuickAddPrefill } from '@/utils/quick-add';

/** Monthly recurrence chosen for a NEW movement; null = one-off. */
export type RecurrenceDraft = {
  /** Last month included (`YYYY-MM`), or null = for life. */
  endMonthKey: string | null;
  /** First payment of a series that started BEFORE this movement, or null. */
  startISO: string | null;
} | null;

export type MovementFormProps = ViewProps & {
  /** Movement being edited, or null when creating a new one. */
  initialMovement: Movement | null;
  /** Seed values for a NEW movement from a quick-add deep link; ignored when
   * editing (`initialMovement` always wins). */
  prefill?: QuickAddPrefill | null;
  /** Active Escalera debts offered for linking when the category is Deuda.
   * Optional link — the user may pay a debt the Escalera doesn't track. */
  debts: Debt[];
  /** The movement WITHOUT id — the caller assigns/keeps it. */
  onSave: (draft: Omit<Movement, 'id'>, recurrence: RecurrenceDraft) => void;
  onCancel: () => void;
  /** Present only when editing. */
  onDelete?: () => void;
  /** Present when editing a recurring instance: ends its template. */
  onStopRecurrence?: () => void;
};

type FormField = 'date' | 'category' | 'concept' | 'amount' | 'recurringStart' | 'recurringEnd';

type FieldErrors = Partial<Record<FormField, string>>;

export function MovementForm({
  initialMovement,
  prefill,
  debts,
  onSave,
  onCancel,
  onDelete,
  onStopRecurrence,
  style,
  ...rest
}: MovementFormProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();

  // Editing always wins; a quick-add prefill only seeds a brand-new form.
  const [type, setType] = useState<MovementType>(
    initialMovement?.type ?? prefill?.type ?? 'expense',
  );
  const [paid, setPaid] = useState(initialMovement?.status !== 'pending');
  // Prefilled through the mask so the field always reads `DD/MM/YYYY`
  // (day/month/year, the app-wide order), matching what typing produces.
  const [dateText, setDateText] = useState(() =>
    maskDateInput(formatISODate(initialMovement?.dateISO ?? todayISO())),
  );
  const [categoryId, setCategoryId] = useState<string | null>(
    initialMovement?.categoryId ?? prefill?.categoryId ?? null,
  );
  const [debtId, setDebtId] = useState<string | null>(initialMovement?.debtId ?? null);
  const [concept, setConcept] = useState(initialMovement?.concept ?? prefill?.concept ?? '');
  const [amountText, setAmountText] = useState(() =>
    initialMovement != null
      ? formatCentsAsEditableAmount(initialMovement.amountCents, i18n.language, currency)
      : (prefill?.amountText ?? ''),
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [focusedField, setFocusedField] = useState<FormField | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  // Monthly recurrence ("fijo") — only offered when creating.
  const isNew = initialMovement == null;
  const [repeatMonthly, setRepeatMonthly] = useState(false);
  const [startDateText, setStartDateText] = useState('');
  const [forever, setForever] = useState(true);
  const [endDateText, setEndDateText] = useState('');

  const example = dateInputExample();
  const categories = categoriesOfType(type);
  // The debt link only makes sense on a debt-category expense.
  const isDebtCategory = type === 'expense' && categoryId === DEBT_EXPENSE_CATEGORY_ID;

  const selectType = (next: MovementType) => {
    setType(next);
    // The dependent list changed ("Listas Validadas"): a category from the
    // other type is never valid here.
    if (categoryId != null && !categoriesOfType(next).some((c) => c.id === categoryId)) {
      setCategoryId(null);
      setDebtId(null);
    }
  };

  const selectCategory = (next: string) => {
    setCategoryId(next);
    if (next !== DEBT_EXPENSE_CATEGORY_ID) {
      setDebtId(null);
    }
  };

  const handleSave = () => {
    const nextErrors: FieldErrors = {};

    const dateISO = parseDateInput(dateText);
    if (dateISO == null) {
      nextErrors.date = t('registro.form.errors.invalidDate', { example });
    }
    if (categoryId == null) {
      nextErrors.category = t('registro.form.errors.categoryRequired');
    }
    if (concept.trim() === '') {
      nextErrors.concept = t('registro.form.errors.conceptRequired');
    }
    const amountCents = parseAmountToCents(amountText, currency);
    if (amountCents == null || amountCents <= 0) {
      nextErrors.amount = t('registro.form.errors.invalidAmount');
    }

    // The start date is optional: a series that began before this movement.
    const wantsStart = isNew && repeatMonthly && startDateText.trim() !== '';
    const startISO = wantsStart ? parseDateInput(startDateText) : null;
    if (wantsStart && (startISO == null || (dateISO != null && startISO > dateISO))) {
      nextErrors.recurringStart = t('registro.form.recurring.errors.invalidStart', { example });
    }

    // The end date only matters for a new recurring movement with an end.
    const wantsEnd = isNew && repeatMonthly && !forever;
    const endISO = wantsEnd ? parseDateInput(endDateText) : null;
    if (wantsEnd && (endISO == null || (dateISO != null && endISO < dateISO))) {
      nextErrors.recurringEnd = t('registro.form.recurring.errors.invalidEnd', { example });
    }

    setErrors(nextErrors);
    if (
      dateISO == null ||
      categoryId == null ||
      amountCents == null ||
      amountCents <= 0 ||
      concept.trim() === '' ||
      nextErrors.recurringStart != null ||
      nextErrors.recurringEnd != null
    ) {
      const firstError =
        nextErrors.date ??
        nextErrors.category ??
        nextErrors.concept ??
        nextErrors.amount ??
        nextErrors.recurringStart ??
        nextErrors.recurringEnd;
      if (firstError != null) {
        AccessibilityInfo.announceForAccessibility(firstError);
      }
      return;
    }

    onSave(
      {
        dateISO,
        type,
        categoryId,
        concept: concept.trim(),
        amountCents,
        status: paid ? 'paid' : 'pending',
        // Conditional so an unlinked movement carries no key at all.
        ...(isDebtCategory && debtId != null ? { debtId } : {}),
      },
      isNew && repeatMonthly
        ? { endMonthKey: endISO != null ? monthKeyOf(endISO) : null, startISO }
        : null,
    );
  };

  const handleDelete = () => {
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      return;
    }
    onDelete?.();
  };

  const inputStyle = (field: FormField) => [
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

  const fieldError = (field: FormField) =>
    errors[field] != null && (
      <ThemedText type="small" themeColor="danger">
        {errors[field]}
      </ThemedText>
    );

  return (
    <ThemedView type="backgroundElement" style={[styles.container, style]} {...rest}>
      <ThemedText type="smallBold">
        {t(initialMovement != null ? 'registro.form.titleEdit' : 'registro.form.titleNew')}
      </ThemedText>

      <View style={styles.segmentRow}>
        {(['expense', 'income', 'saving'] as const).map((option) => {
          const selected = type === option;
          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => selectType(option)}
              style={({ pressed }) => [
                styles.segment,
                { backgroundColor: selected ? theme.accent : theme.backgroundSelected },
                pressed && styles.pressed,
              ]}>
              <ThemedText type="smallBold" themeColor={selected ? 'onAccent' : 'text'}>
                {t(`registro.type.${option}`)}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.field}>
        <ThemedText type="smallBold">{t('registro.form.date.label')}</ThemedText>
        <TextInput
          value={dateText}
          onChangeText={(text) => setDateText(maskDateInput(text))}
          keyboardType="numbers-and-punctuation"
          onFocus={() => setFocusedField('date')}
          onBlur={() => setFocusedField((prev) => (prev === 'date' ? null : prev))}
          style={inputStyle('date')}
          accessibilityLabel={t('registro.form.date.label')}
          accessibilityHint={t('registro.form.date.help', { example })}
          accessibilityValue={errors.date != null ? { text: errors.date } : undefined}
          placeholder={example}
          placeholderTextColor={theme.textSecondary}
        />
        {fieldError('date')}
      </View>

      <View style={styles.field}>
        <ThemedText type="smallBold">{t('registro.form.category.label')}</ThemedText>
        <View style={styles.chipWrap}>
          {categories.map((category) => {
            const selected = categoryId === category.id;
            return (
              <Pressable
                key={category.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => selectCategory(category.id)}
                style={({ pressed }) => [
                  styles.chip,
                  { backgroundColor: selected ? theme.accent : theme.backgroundSelected },
                  pressed && styles.pressed,
                ]}>
                <ThemedText type="small" themeColor={selected ? 'onAccent' : 'text'}>
                  {t(`finance.categories.${category.id}`)}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
        {fieldError('category')}
      </View>

      {isDebtCategory && (
        <View style={styles.field}>
          <ThemedText type="smallBold">{t('registro.form.debt.label')}</ThemedText>
          {debts.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
              {t('registro.form.debt.empty')}
            </ThemedText>
          ) : (
            <View
              style={styles.chipWrap}
              accessibilityHint={t('registro.form.debt.help')}>
              {debts.map((debt) => {
                const selected = debtId === debt.id;
                const name = debt.name !== '' ? debt.name : t('hierarchy.debts.unnamed');
                return (
                  <Pressable
                    key={debt.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={t('registro.form.debt.a11y', { debt: name })}
                    accessibilityHint={t('registro.form.debt.help')}
                    // Tapping the selected debt unlinks it (the link is
                    // optional — guidance, never a barrier).
                    onPress={() => setDebtId(selected ? null : debt.id)}
                    style={({ pressed }) => [
                      styles.chip,
                      { backgroundColor: selected ? theme.accent : theme.backgroundSelected },
                      pressed && styles.pressed,
                    ]}>
                    <ThemedText type="small" themeColor={selected ? 'onAccent' : 'text'}>
                      {name}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      )}

      <View style={styles.field}>
        <ThemedText type="smallBold">{t('registro.form.concept.label')}</ThemedText>
        <TextInput
          value={concept}
          onChangeText={setConcept}
          onFocus={() => setFocusedField('concept')}
          onBlur={() => setFocusedField((prev) => (prev === 'concept' ? null : prev))}
          style={inputStyle('concept')}
          accessibilityLabel={t('registro.form.concept.label')}
          accessibilityHint={t('registro.form.concept.help')}
          accessibilityValue={errors.concept != null ? { text: errors.concept } : undefined}
          placeholder={t('registro.form.concept.placeholder')}
          placeholderTextColor={theme.textSecondary}
        />
        {fieldError('concept')}
      </View>

      <View style={styles.field}>
        <ThemedText type="smallBold">{t('registro.form.amount.label')}</ThemedText>
        <TextInput
          value={amountText}
          onChangeText={setAmountText}
          keyboardType="decimal-pad"
          onFocus={() => setFocusedField('amount')}
          onBlur={() => setFocusedField((prev) => (prev === 'amount' ? null : prev))}
          style={inputStyle('amount')}
          accessibilityLabel={t('registro.form.amount.label')}
          accessibilityValue={errors.amount != null ? { text: errors.amount } : undefined}
          placeholder="0"
          placeholderTextColor={theme.textSecondary}
        />
        {fieldError('amount')}
      </View>

      <View style={styles.switchRow}>
        <ThemedText type="smallBold" style={styles.switchLabel} numberOfLines={1}>
          {t('registro.form.paid.label')}
        </ThemedText>
        <Switch
          value={paid}
          onValueChange={setPaid}
          accessibilityLabel={t('registro.form.paid.label')}
          accessibilityHint={t('registro.form.paid.help')}
        />
      </View>

      {isNew && (
        <View style={styles.field}>
          <View style={styles.switchRow}>
            <ThemedText type="smallBold" style={styles.switchLabel} numberOfLines={1}>
              {t('registro.form.recurring.label')}
            </ThemedText>
            <Switch
              value={repeatMonthly}
              onValueChange={setRepeatMonthly}
              accessibilityLabel={t('registro.form.recurring.label')}
              accessibilityHint={t('registro.form.recurring.help')}
            />
          </View>

          {repeatMonthly && (
            <>
              <ThemedText type="smallBold" style={styles.recurringSubfield}>
                {t('registro.form.recurring.startLabel')}
              </ThemedText>
              <TextInput
                value={startDateText}
                onChangeText={(text) => setStartDateText(maskDateInput(text))}
                keyboardType="numbers-and-punctuation"
                onFocus={() => setFocusedField('recurringStart')}
                onBlur={() =>
                  setFocusedField((prev) => (prev === 'recurringStart' ? null : prev))
                }
                style={inputStyle('recurringStart')}
                accessibilityLabel={t('registro.form.recurring.startLabel')}
                accessibilityHint={t('registro.form.recurring.startHelp')}
                accessibilityValue={
                  errors.recurringStart != null ? { text: errors.recurringStart } : undefined
                }
                placeholder={example}
                placeholderTextColor={theme.textSecondary}
              />
              {fieldError('recurringStart')}

              <View style={[styles.segmentRow, styles.recurringSubfield]}>
                {([true, false] as const).map((isForever) => {
                  const selected = forever === isForever;
                  return (
                    <Pressable
                      key={String(isForever)}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => setForever(isForever)}
                      style={({ pressed }) => [
                        styles.segment,
                        { backgroundColor: selected ? theme.accent : theme.backgroundSelected },
                        pressed && styles.pressed,
                      ]}>
                      <ThemedText type="smallBold" themeColor={selected ? 'onAccent' : 'text'}>
                        {t(
                          isForever
                            ? 'registro.form.recurring.forever'
                            : 'registro.form.recurring.until',
                        )}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>

              {!forever && (
                <>
                  <TextInput
                    value={endDateText}
                    onChangeText={(text) => setEndDateText(maskDateInput(text))}
                    keyboardType="numbers-and-punctuation"
                    onFocus={() => setFocusedField('recurringEnd')}
                    onBlur={() =>
                      setFocusedField((prev) => (prev === 'recurringEnd' ? null : prev))
                    }
                    style={inputStyle('recurringEnd')}
                    accessibilityLabel={t('registro.form.recurring.endLabel')}
                    accessibilityHint={t('registro.form.recurring.endHelp')}
                    accessibilityValue={
                      errors.recurringEnd != null ? { text: errors.recurringEnd } : undefined
                    }
                    placeholder={example}
                    placeholderTextColor={theme.textSecondary}
                  />
                  {fieldError('recurringEnd')}
                </>
              )}
            </>
          )}
        </View>
      )}

      {onStopRecurrence != null && (
        <Pressable
          onPress={onStopRecurrence}
          accessibilityRole="button"
          accessibilityLabel={t('registro.form.recurring.stop')}
          accessibilityHint={t('registro.form.recurring.manageBody')}
          style={({ pressed }) => [
            styles.button,
            styles.secondaryButton,
            { borderColor: theme.backgroundSelected },
            pressed && styles.pressed,
          ]}>
          <ThemedText type="smallBold">{t('registro.form.recurring.stop')}</ThemedText>
        </Pressable>
      )}

      <View style={styles.buttonRow}>
        {onDelete != null && (
          <Pressable
            onPress={handleDelete}
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, styles.deleteButton, pressed && styles.pressed]}>
            <ThemedText type="smallBold" themeColor="danger">
              {t(confirmingDelete ? 'registro.form.deleteConfirm' : 'registro.form.delete')}
            </ThemedText>
          </Pressable>
        )}
        <View style={styles.buttonSpacer} />
        <Pressable
          onPress={onCancel}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.button,
            styles.secondaryButton,
            { borderColor: theme.backgroundSelected },
            pressed && styles.pressed,
          ]}>
          <ThemedText type="smallBold">{t('registro.form.cancel')}</ThemedText>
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
            {t('registro.form.save')}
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
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  switchLabel: {
    flexShrink: 1,
  },
  recurringSubfield: {
    marginTop: Spacing.one,
  },
  chip: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
    minHeight: 44,
    justifyContent: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  buttonSpacer: {
    flex: 1,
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
  deleteButton: {
    paddingHorizontal: 0,
    // The confirm label is long: wrap it inside the row instead of pushing
    // Cancel/Save past the card edge.
    flexShrink: 1,
    alignItems: 'flex-start',
  },
  pressed: {
    opacity: 0.7,
  },
});
