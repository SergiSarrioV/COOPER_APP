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

export type CategoryTileProps = ViewProps & {
  summary: CategorySummary;
  onSaveBudget: (amountCents: number | null) => Promise<void>;
  auto?: boolean;
};

/**
 * Square-ish bento tile for Presupuesto vs Real — name, amount and a bar
 * stacked; sits in a 2-column grid so categories read in parallel.
 */
export function CategoryTile({
  summary,
  onSaveBudget,
  auto = false,
  style,
  ...rest
}: CategoryTileProps) {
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
      await onSaveBudget(amountCents > 0 ? amountCents : null);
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
        ? t('dashboard.budget.over', {
            amount: formatCentsAsCurrency(deviation, i18n.language, currency),
          })
        : deviation < 0
          ? t('dashboard.budget.under', {
              amount: formatCentsAsCurrency(-deviation, i18n.language, currency),
            })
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

  if (editing) {
    return (
      <ThemedView type="backgroundElement" style={[styles.editingCard, style]} {...rest}>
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
                backgroundColor: theme.background,
                borderColor:
                  error != null ? theme.danger : focused ? theme.accent : theme.backgroundSelected,
              },
            ]}
            accessibilityLabel={t('dashboard.budget.editTitle', { category: name })}
            accessibilityValue={error != null ? { text: error } : undefined}
            placeholder="0"
            placeholderTextColor={theme.textSecondary}
          />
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
      </ThemedView>
    );
  }

  return (
    <ThemedView type="backgroundElement" style={[styles.tile, style]} {...rest}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('dashboard.a11y.editBudget', { category: name })}
        accessibilityHint={`${actual}. ${plannedA11y}${deviationLabel != null ? `. ${deviationLabel}` : ''}`}
        onPress={openEditor}
        style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}>
        <View style={styles.topRow}>
          <ThemedText type="smallBold" style={styles.name} numberOfLines={1}>
            {name}
          </ThemedText>
          {auto && (
            <View style={[styles.autoBadge, { backgroundColor: theme.backgroundSelected }]}>
              <ThemedText type="small" themeColor="accentText">
                {t('dashboard.autoBudget.badge')}
              </ThemedText>
            </View>
          )}
        </View>

        <ThemedText
          type="subtitle"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          style={styles.amount}>
          {actual}
        </ThemedText>

        <View style={styles.footer}>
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
          {hasBudget && deviationLabel != null && (
            <ThemedText
              type="smallBold"
              themeColor={overBudget ? 'danger' : 'textSecondary'}
              numberOfLines={1}
              style={styles.deviation}>
              {deviationLabel}
            </ThemedText>
          )}
        </View>
      </Pressable>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderRadius: Radius.card,
    flexGrow: 1,
    flexBasis: '47%',
    maxWidth: '48.5%',
    aspectRatio: 1.05,
    overflow: 'hidden',
  },
  editingCard: {
    borderRadius: Radius.card,
    flexBasis: '100%',
    maxWidth: '100%',
    width: '100%',
  },
  pressable: {
    flex: 1,
    padding: Spacing.three,
    justifyContent: 'space-between',
    gap: Spacing.one,
    minHeight: 44,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  name: {
    flex: 1,
    minWidth: 0,
  },
  autoBadge: {
    paddingHorizontal: Spacing.one,
    borderRadius: Radius.pill,
    flexShrink: 0,
  },
  amount: {
    fontVariant: ['tabular-nums'],
  },
  footer: {
    gap: Spacing.one,
  },
  track: {
    height: 8,
    borderRadius: Radius.pill,
    overflow: 'hidden',
    alignSelf: 'stretch',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
  deviation: {
    fontVariant: ['tabular-nums'],
  },
  editor: {
    padding: Spacing.three,
    gap: Spacing.two,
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
