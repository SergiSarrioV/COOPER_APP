import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View, type ViewProps } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { Entrance } from '@/components/entrance';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Motion, Radius, Spacing } from '@/constants/theme';
import type { CategorySummary } from '@/core/finance';
import { useCurrency } from '@/hooks/use-currency';
import { useTheme } from '@/hooks/use-theme';
import { formatCentsAsEditableAmount, formatCentsAsCurrency, parseAmountToCents } from '@/utils/money';

export type CategoryRowProps = ViewProps & {
  summary: CategorySummary;
  /** Present on budgetable (expense) rows: tap opens the budget editor. */
  onSaveBudget?: (amountCents: number | null) => Promise<void>;
  /** True while Cooper manages this category's budget (50/30/20). Editing
   * still works — a saved value turns the month manual and drops the badge. */
  auto?: boolean;
  /** Inside a grouped card: no own background, hairline under (except last). */
  embedded?: boolean;
  /** Last row in an embedded group — skips the divider. */
  last?: boolean;
};

/**
 * Compact budget-vs-real line. One row of chrome; the bar carries the signal.
 * No-budget rows stay single-line (status only in a11y).
 */
export function CategoryRow({
  summary,
  onSaveBudget,
  auto = false,
  embedded = false,
  last = false,
  style,
  ...rest
}: CategoryRowProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();

  const [editing, setEditing] = useState(false);
  const [budgetText, setBudgetText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);

  const name = t(`finance.categories.${summary.categoryId}`);
  const actual = formatCentsAsCurrency(summary.actualCents, i18n.language, currency);
  const hasBudget = summary.budgetCents != null && summary.budgetCents > 0;

  const openEditor = () => {
    setBudgetText(
      summary.budgetCents != null
        ? formatCentsAsEditableAmount(summary.budgetCents, i18n.language, currency)
        : '',
    );
    setError(null);
    setEditing(true);
  };

  const handleSave = async () => {
    const trimmed = budgetText.trim();
    const amountCents = trimmed === '' ? 0 : parseAmountToCents(trimmed, currency);
    if (amountCents == null) {
      setError(t('dashboard.budget.errors.invalidAmount'));
      return;
    }
    try {
      await onSaveBudget?.(amountCents > 0 ? amountCents : null);
      setEditing(false);
      setError(null);
    } catch {
      setError(t('dashboard.budget.errors.saveFailed'));
    }
  };

  const deviation = summary.deviationCents;
  const deviationLabel =
    deviation == null
      ? null
      : deviation > 0
        ? t('dashboard.budget.over', { amount: formatCentsAsCurrency(deviation, i18n.language, currency) })
        : deviation < 0
          ? t('dashboard.budget.under', { amount: formatCentsAsCurrency(-deviation, i18n.language, currency) })
          : t('dashboard.budget.exact');
  const overBudget = deviation != null && deviation > 0;

  const ratio = hasBudget ? Math.min(1, summary.actualCents / summary.budgetCents!) : null;

  const fillPercent = useSharedValue(0);
  useEffect(() => {
    fillPercent.value = withSpring(ratio != null ? Math.round(ratio * 100) : 0, {
      ...Motion.spring,
      reduceMotion: ReduceMotion.System,
    });
  }, [ratio, fillPercent]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${fillPercent.value}%` }));

  const plannedA11y = hasBudget
    ? t('dashboard.budget.planned', {
        amount: formatCentsAsCurrency(summary.budgetCents!, i18n.language, currency),
      })
    : t('dashboard.budget.none');
  const a11yHint =
    onSaveBudget != null
      ? `${actual}. ${plannedA11y}${deviationLabel != null ? `. ${deviationLabel}` : ''}`
      : undefined;

  const body = (
    <>
      <Pressable
        disabled={onSaveBudget == null || editing}
        accessibilityRole={onSaveBudget != null ? 'button' : undefined}
        accessibilityLabel={
          onSaveBudget != null ? t('dashboard.a11y.editBudget', { category: name }) : undefined
        }
        accessibilityHint={a11yHint}
        onPress={openEditor}
        style={({ pressed }) => [styles.rowPressable, pressed && styles.pressed]}>
        <View style={styles.headerRow}>
          <View style={styles.nameGroup}>
            <ThemedText type="smallBold" style={styles.name} numberOfLines={1}>
              {name}
            </ThemedText>
            {auto && onSaveBudget != null && !editing && (
              <View style={[styles.autoBadge, { backgroundColor: theme.backgroundSelected }]}>
                <ThemedText type="small" themeColor="accentText">
                  {t('dashboard.autoBudget.badge')}
                </ThemedText>
              </View>
            )}
          </View>
          <ThemedText type="smallBold" style={styles.amount}>
            {actual}
          </ThemedText>
          {onSaveBudget != null && !editing && hasBudget && deviationLabel != null && (
            <View
              style={[
                styles.deviationChip,
                { backgroundColor: overBudget ? theme.accentSoft : theme.backgroundSelected },
              ]}>
              <ThemedText
                type="smallBold"
                themeColor={overBudget ? 'danger' : 'textSecondary'}
                numberOfLines={1}>
                {deviationLabel}
              </ThemedText>
            </View>
          )}
        </View>

        {onSaveBudget != null && !editing && (
          <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
            {ratio != null && (
              <Animated.View
                style={[
                  styles.fill,
                  { backgroundColor: overBudget ? theme.danger : theme.accent },
                  fillStyle,
                ]}
              />
            )}
          </View>
        )}
      </Pressable>

      {editing && (
        <Entrance style={styles.editor}>
          <ThemedText type="smallBold">
            {t('dashboard.budget.editTitle', { category: name })}
          </ThemedText>
          <TextInput
            value={budgetText}
            onChangeText={setBudgetText}
            keyboardType="decimal-pad"
            autoFocus
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={[
              styles.input,
              {
                color: theme.text,
                backgroundColor: theme.backgroundElement,
                borderColor:
                  error != null ? theme.danger : focused ? theme.accent : theme.backgroundSelected,
              },
            ]}
            accessibilityLabel={t('dashboard.budget.editTitle', { category: name })}
            accessibilityValue={error != null ? { text: error } : undefined}
            placeholder="0"
            placeholderTextColor={theme.textSecondary}
          />
          <ThemedText type="small" themeColor="textSecondary">
            {t('dashboard.budget.help')}
          </ThemedText>
          {error != null && (
            <ThemedText type="small" themeColor="danger">
              {error}
            </ThemedText>
          )}
          <View style={styles.buttonRow}>
            <Pressable
              onPress={() => setEditing(false)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.button,
                styles.secondaryButton,
                { borderColor: theme.backgroundSelected },
                pressed && styles.pressed,
              ]}>
              <ThemedText type="smallBold">{t('dashboard.budget.cancel')}</ThemedText>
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
                {t('dashboard.budget.save')}
              </ThemedText>
            </Pressable>
          </View>
        </Entrance>
      )}
    </>
  );

  if (embedded) {
    return (
      <View
        style={[
          !last && {
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: theme.backgroundSelected,
          },
          style,
        ]}
        {...rest}>
        {body}
      </View>
    );
  }

  return (
    <ThemedView type="backgroundElement" style={[styles.container, style]} {...rest}>
      {body}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: Radius.control,
  },
  rowPressable: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    gap: Spacing.one,
    minHeight: 44,
    justifyContent: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  nameGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    minWidth: 0,
  },
  name: {
    flexShrink: 1,
  },
  amount: {
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
  autoBadge: {
    paddingHorizontal: Spacing.one,
    borderRadius: Radius.pill,
    flexShrink: 0,
  },
  deviationChip: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    flexShrink: 1,
    maxWidth: '36%',
  },
  track: {
    height: 6,
    borderRadius: Radius.pill,
    overflow: 'hidden',
    alignSelf: 'stretch',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
  editor: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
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
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.two,
    marginTop: Spacing.one,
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
  },
  pressed: {
    opacity: 0.7,
  },
});
