import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import {
  bucketOfCategory,
  categoriesOfType,
  type AutoBudgetPlan,
  type BudgetBucket,
} from '@/core/finance';
import { useCurrency } from '@/hooks/use-currency';
import { formatMonthKey } from '@/utils/dates';
import { formatCentsAsCurrency } from '@/utils/money';

export type AutoBudgetSheetProps = {
  visible: boolean;
  onClose: () => void;
  /** The month's derivation — amounts, salary origin and soft warnings. */
  plan: AutoBudgetPlan;
  /** The filter selection for the month (manual-overridden ids included). */
  selectedIds: readonly string[];
  /** Persists the new selection for the month onward. */
  onChange: (categoryIds: string[]) => Promise<void>;
};

/**
 * The 50/30/20 configurator: one switch per expense category, grouped by
 * bucket (needs 50 % / wants 30 %), each active row showing the amount
 * Cooper derived. Warnings are soft — a bucket exhausted by manual budgets
 * or a missing salary explains itself, it never blocks a toggle.
 */
export function AutoBudgetSheet({
  visible,
  onClose,
  plan,
  selectedIds,
  onChange,
}: AutoBudgetSheetProps) {
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();
  const [busy, setBusy] = useState(false);

  const plannedByCategory = new Map(plan.budgets.map((row) => [row.categoryId, row.amountCents]));
  const managed = new Set(plan.managedCategoryIds);
  const selected = new Set(selectedIds);

  const toggle = async (categoryId: string, active: boolean) => {
    setBusy(true);
    try {
      const next = active
        ? [...selectedIds, categoryId]
        : selectedIds.filter((id) => id !== categoryId);
      await onChange(next);
    } finally {
      setBusy(false);
    }
  };

  const salaryLine =
    plan.salaryOrigin === 'registered'
      ? t('dashboard.autoBudget.salaryRegistered', {
          month: formatMonthKey(plan.monthKey, i18n.language),
          amount: formatCentsAsCurrency(plan.salaryCents ?? 0, i18n.language, currency),
        })
      : plan.salaryOrigin === 'fallback'
        ? t('dashboard.autoBudget.salaryFallback', {
            amount: formatCentsAsCurrency(plan.salaryCents ?? 0, i18n.language, currency),
          })
        : t('dashboard.autoBudget.salaryNone');

  const bucketSection = (bucket: BudgetBucket) => {
    const categories = categoriesOfType('expense').filter(
      (category) => bucketOfCategory(category.id) === bucket,
    );
    const exhausted = plan.exhaustedBuckets.includes(bucket);
    return (
      <View style={styles.section}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          {t(bucket === 'needs' ? 'dashboard.autoBudget.needsSection' : 'dashboard.autoBudget.wantsSection')}
        </ThemedText>
        {exhausted && (
          <ThemedText type="small" themeColor="danger">
            {t(
              bucket === 'needs'
                ? 'dashboard.autoBudget.exhaustedNeeds'
                : 'dashboard.autoBudget.exhaustedWants',
            )}
          </ThemedText>
        )}
        <ThemedView type="backgroundElement" style={styles.card}>
          {categories.map((category) => {
            const name = t(`finance.categories.${category.id}`);
            const isSelected = selected.has(category.id);
            const plannedCents = plannedByCategory.get(category.id);
            // Selected but not managed = a stored row overrides it this month.
            const overridden = isSelected && !managed.has(category.id);
            return (
              <View key={category.id} style={styles.row}>
                <View style={styles.rowText}>
                  <ThemedText type="smallBold" numberOfLines={1}>
                    {name}
                  </ThemedText>
                  {isSelected && plannedCents != null && (
                    <ThemedText type="small" themeColor="accentText" style={styles.amount}>
                      {t('dashboard.autoBudget.cooperAmount', {
                        amount: formatCentsAsCurrency(plannedCents, i18n.language, currency),
                      })}
                    </ThemedText>
                  )}
                  {overridden && (
                    <ThemedText type="small" themeColor="textSecondary">
                      {t('dashboard.autoBudget.manualOverride')}
                    </ThemedText>
                  )}
                </View>
                <Switch
                  value={isSelected}
                  disabled={busy}
                  onValueChange={(value) => void toggle(category.id, value)}
                  accessibilityLabel={t('dashboard.autoBudget.a11y.toggle', { category: name })}
                />
              </View>
            );
          })}
        </ThemedView>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
      onDismiss={onClose}>
      {visible && (
        <ThemedView style={styles.container}>
          <SafeAreaView style={styles.safeArea} edges={['bottom']}>
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}>
              <View style={styles.header}>
                <ThemedText type="subtitle" style={styles.title}>
                  {t('dashboard.autoBudget.title')}
                </ThemedText>
                <Pressable
                  onPress={onClose}
                  accessibilityRole="button"
                  style={({ pressed }) => pressed && styles.pressed}>
                  <ThemedText type="linkPrimary">{t('dashboard.autoBudget.done')}</ThemedText>
                </Pressable>
              </View>

              <ThemedText type="small" themeColor="textSecondary">
                {t('dashboard.autoBudget.intro')}
              </ThemedText>

              <ThemedView type="backgroundElement" style={styles.card}>
                <ThemedText
                  type="small"
                  themeColor={plan.salaryOrigin == null ? 'danger' : 'textSecondary'}>
                  {salaryLine}
                </ThemedText>
              </ThemedView>

              {bucketSection('needs')}
              {bucketSection('wants')}
            </ScrollView>
          </SafeAreaView>
        </ThemedView>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  safeArea: {
    flex: 1,
    maxWidth: MaxContentWidth,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.four,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  title: {
    flex: 1,
  },
  section: {
    gap: Spacing.two,
  },
  card: {
    padding: Spacing.three,
    borderRadius: Radius.card,
    gap: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    minHeight: 44,
  },
  rowText: {
    flexShrink: 1,
    gap: Spacing.half,
  },
  amount: {
    fontVariant: ['tabular-nums'],
  },
  pressed: {
    opacity: 0.7,
  },
});
