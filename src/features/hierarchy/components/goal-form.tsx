import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  Alert,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type ViewProps,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import type { Goal } from '@/core/goals';
import { newGoalId } from '@/data/goals-repository';
import { useCurrency } from '@/hooks/use-currency';
import { useTheme } from '@/hooks/use-theme';
import { formatCentsAsCurrency, formatCentsAsEditableAmount, parseAmountToCents } from '@/utils/money';

export type GoalFormProps = ViewProps & {
  /** Goal being edited, or null when adding a new one. */
  initialGoal: Goal | null;
  /** Savings still unassigned if this goal's own slice were released — the
   * form shows it and warns (never blocks) when the user assigns more. */
  availableCents: number;
  onSave: (goal: Goal) => void;
  onCancel: () => void;
  /** Only offered while editing an existing goal. */
  onDelete?: (id: string) => void;
};

type Field = 'name' | 'target' | 'assigned' | 'due';

type FieldErrors = Partial<Record<Field, string>>;

/**
 * `''` → null (not provided); invalid → undefined. Accepts `6/2027`,
 * `06/2027`, `6-2027` and `2027-06` — target months are typed, never
 * picked, so the parse is deliberately forgiving about the common ways to
 * write one (same UX as the debt deadline).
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

/**
 * Inline editor for one goal: name and target are required, the assigned
 * slice defaults to 0 and MAY exceed the unassigned savings — the form
 * warns but never blocks (the envelope is the user's choice, not a limit).
 */
export function GoalForm({
  initialGoal,
  availableCents,
  onSave,
  onCancel,
  onDelete,
  style,
  ...rest
}: GoalFormProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();

  const [name, setName] = useState(initialGoal?.name ?? '');
  const [targetText, setTargetText] = useState(() =>
    formatCentsAsEditableAmount(initialGoal?.targetCents, i18n.language, currency),
  );
  // formatCentsAsEditableAmount collapses 0 to '' — fine here, because for
  // this field '' already MEANS 0 (nothing set aside yet).
  const [assignedText, setAssignedText] = useState(() =>
    formatCentsAsEditableAmount(initialGoal?.assignedCents, i18n.language, currency),
  );
  const [dueText, setDueText] = useState(() => formatDueMonthEditable(initialGoal?.dueMonthKey ?? null));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [focusedField, setFocusedField] = useState<Field | null>(null);

  // Live, soft honesty warning: assigning more than the unassigned pot is
  // allowed (D1: warn, never block), but the user must see it while typing.
  const typedAssignedCents =
    assignedText.trim() === '' ? 0 : parseAmountToCents(assignedText, currency);
  const overAssigning = typedAssignedCents != null && typedAssignedCents > availableCents;

  const handleSave = (achieved: boolean) => {
    const nextErrors: FieldErrors = {};

    if (name.trim() === '') {
      nextErrors.name = t('hierarchy.personalGoals.form.errors.nameRequired');
    }

    const targetCents = targetText.trim() === '' ? null : parseAmountToCents(targetText, currency);
    if (targetText.trim() === '') {
      nextErrors.target = t('hierarchy.personalGoals.form.errors.targetRequired');
    } else if (targetCents == null || targetCents <= 0) {
      nextErrors.target = t('hierarchy.form.errors.invalidAmount');
    }

    // Empty means 0 here: a goal starts unfunded, never "unknown".
    const assignedCents = assignedText.trim() === '' ? 0 : parseAmountToCents(assignedText, currency);
    if (assignedCents == null) {
      nextErrors.assigned = t('hierarchy.form.errors.invalidAmount');
    }

    const dueMonthKey = parseDueMonthInput(dueText);
    if (dueMonthKey === undefined) {
      nextErrors.due = t('hierarchy.personalGoals.form.errors.invalidMonth');
    }

    setErrors(nextErrors);
    if (
      Object.keys(nextErrors).length > 0 ||
      targetCents == null ||
      targetCents <= 0 ||
      assignedCents == null ||
      dueMonthKey === undefined
    ) {
      const firstErrorMessage =
        nextErrors.name ?? nextErrors.target ?? nextErrors.assigned ?? nextErrors.due;
      if (firstErrorMessage != null) {
        AccessibilityInfo.announceForAccessibility(firstErrorMessage);
      }
      return;
    }

    onSave({
      id: initialGoal?.id ?? newGoalId(),
      name: name.trim(),
      targetCents,
      assignedCents,
      dueMonthKey,
      // Achieved is ALWAYS an explicit user action (this button or the row's
      // archive): a goal is never marked achieved on its own.
      achieved,
      // Any edit refreshes the ordering signal.
      updatedAt: new Date().toISOString(),
    });
  };

  const confirmDelete = () => {
    if (initialGoal == null || onDelete == null) {
      return;
    }
    Alert.alert(
      t('hierarchy.personalGoals.form.deleteTitle'),
      t('hierarchy.personalGoals.form.deleteBody'),
      [
        { text: t('hierarchy.form.cancel'), style: 'cancel' },
        {
          text: t('hierarchy.personalGoals.form.delete'),
          style: 'destructive',
          onPress: () => onDelete(initialGoal.id),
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
    options: {
      keyboard?: 'decimal-pad' | 'numbers-and-punctuation';
      placeholder?: string;
      help?: string;
      warning?: string | null;
    } = {},
  ) => (
    <View style={styles.field}>
      <ThemedText type="smallBold">{t(`hierarchy.personalGoals.form.${field}.label`)}</ThemedText>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={options.keyboard ?? 'decimal-pad'}
        onFocus={() => setFocusedField(field)}
        onBlur={() => setFocusedField((prev) => (prev === field ? null : prev))}
        style={inputStyle(field)}
        accessibilityLabel={t(`hierarchy.personalGoals.form.${field}.label`)}
        accessibilityHint={options.help ?? t(`hierarchy.personalGoals.form.${field}.help`)}
        accessibilityValue={errors[field] != null ? { text: errors[field] } : undefined}
        placeholder={options.placeholder}
        placeholderTextColor={theme.textSecondary}
      />
      {options.help != null && (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
          {options.help}
        </ThemedText>
      )}
      {options.warning != null && (
        <ThemedText type="small" themeColor="danger">
          {options.warning}
        </ThemedText>
      )}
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
        {t(
          initialGoal == null
            ? 'hierarchy.personalGoals.form.addTitle'
            : 'hierarchy.personalGoals.form.editTitle',
        )}
      </ThemedText>

      <View style={styles.field}>
        <ThemedText type="smallBold">{t('hierarchy.personalGoals.form.name.label')}</ThemedText>
        <TextInput
          value={name}
          onChangeText={setName}
          onFocus={() => setFocusedField('name')}
          onBlur={() => setFocusedField((prev) => (prev === 'name' ? null : prev))}
          style={inputStyle('name')}
          accessibilityLabel={t('hierarchy.personalGoals.form.name.label')}
          accessibilityValue={errors.name != null ? { text: errors.name } : undefined}
          placeholder={t('hierarchy.personalGoals.form.name.placeholder')}
          placeholderTextColor={theme.textSecondary}
        />
        {errors.name != null && (
          <ThemedText type="small" themeColor="danger">
            {errors.name}
          </ThemedText>
        )}
      </View>

      {renderAmountField('target', targetText, setTargetText)}
      {renderAmountField('assigned', assignedText, setAssignedText, {
        help: t('hierarchy.personalGoals.form.assigned.help', {
          amount: formatCentsAsCurrency(availableCents, i18n.language, currency),
        }),
        warning: overAssigning ? t('hierarchy.personalGoals.form.overAssignWarning') : null,
      })}
      {renderAmountField('due', dueText, setDueText, {
        keyboard: 'numbers-and-punctuation',
        placeholder: t('hierarchy.personalGoals.form.due.placeholder'),
      })}

      {initialGoal != null && (
        <Pressable
          accessibilityRole="button"
          onPress={() => handleSave(!initialGoal.achieved)}
          style={({ pressed }) => [
            styles.secondaryButton,
            { borderColor: theme.backgroundSelected },
            pressed && styles.pressed,
          ]}>
          <ThemedText type="smallBold">
            {t(
              initialGoal.achieved
                ? 'hierarchy.personalGoals.form.reopen'
                : 'hierarchy.personalGoals.form.achieve',
            )}
          </ThemedText>
        </Pressable>
      )}

      <View style={styles.actionsRow}>
        {initialGoal != null && onDelete != null && (
          <Pressable
            accessibilityRole="button"
            onPress={confirmDelete}
            style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
            <ThemedText type="smallBold" themeColor="danger">
              {t('hierarchy.personalGoals.form.delete')}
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
            onPress={() => handleSave(initialGoal?.achieved ?? false)}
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
