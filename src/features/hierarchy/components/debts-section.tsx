import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import {
  activeDebts,
  expensiveDebtFreeMonthKey,
  sortDebts,
  type Debt,
} from '@/core/debts';
import { monthKeyOf } from '@/core/finance';
import { useTheme } from '@/hooks/use-theme';
import { formatMonthKey, todayISO } from '@/utils/dates';

import { DebtForm } from './debt-form';
import { DebtRow } from './debt-row';

export type DebtsSectionProps = ViewProps & {
  debts: Debt[];
  /** Per debt, paid Registro expenses linked since its last update. */
  paidSinceUpdateByDebt?: ReadonlyMap<string, number>;
  onSaveDebt: (debt: Debt) => Promise<void>;
  onRemoveDebt: (id: string) => Promise<void>;
};

/**
 * The debts registry inside the Escalera: aggregate headline (debt-free
 * month = the LATEST individual payoff, or nothing honest to say), the
 * sorted list, and the inline add/edit form. Deleting is for mistakes —
 * paid-off debts are settled instead, so the level-2 ratio never jumps
 * backwards.
 */
export function DebtsSection({
  debts,
  paidSinceUpdateByDebt,
  onSaveDebt,
  onRemoveDebt,
  style,
  ...rest
}: DebtsSectionProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const [editing, setEditing] = useState<Debt | null>(null);
  const [adding, setAdding] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const active = activeDebts(debts);
  const expensiveActive = active.filter((debt) => debt.expensive);
  const freeMonthKey = expensiveDebtFreeMonthKey(debts, monthKeyOf(todayISO()));

  const closeForm = () => {
    setEditing(null);
    setAdding(false);
    setSaveFailed(false);
  };

  // Same failure idiom as the screen's snapshot form: keep the form open so
  // no typed data is lost, and announce the error for screen readers.
  const failSave = () => {
    setSaveFailed(true);
    AccessibilityInfo.announceForAccessibility(t('hierarchy.form.errors.saveFailed'));
  };

  const handleSave = async (debt: Debt) => {
    try {
      await onSaveDebt(debt);
      closeForm();
    } catch {
      failSave();
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await onRemoveDebt(id);
      closeForm();
    } catch {
      failSave();
    }
  };

  const saveError = saveFailed ? (
    <ThemedText type="small" themeColor="danger" style={styles.errorText}>
      {t('hierarchy.form.errors.saveFailed')}
    </ThemedText>
  ) : null;

  return (
    <View style={[styles.container, style]} {...rest}>
      {expensiveActive.length === 0 ? (
        <ThemedView type="backgroundElement" style={styles.headline}>
          <ThemedText type="small" themeColor="textSecondary">
            {t(active.length === 0 ? 'hierarchy.debts.none' : 'hierarchy.debts.noneExpensive')}
          </ThemedText>
        </ThemedView>
      ) : (
        <ThemedView type="backgroundElement" style={styles.headline}>
          {freeMonthKey != null ? (
            <ThemedText type="smallBold">
              {t('hierarchy.debts.freeBy', {
                month: formatMonthKey(freeMonthKey, i18n.language),
              })}
            </ThemedText>
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              {t('hierarchy.debts.noPayment')}
            </ThemedText>
          )}
        </ThemedView>
      )}

      {sortDebts(debts).map((debt) =>
        editing?.id === debt.id ? (
          <View key={debt.id} style={styles.formWrap}>
            <DebtForm
              initialDebt={editing}
              onSave={handleSave}
              onCancel={closeForm}
              onDelete={handleDelete}
            />
            {saveError}
          </View>
        ) : (
          <DebtRow
            key={debt.id}
            debt={debt}
            paidSinceUpdateCents={paidSinceUpdateByDebt?.get(debt.id) ?? 0}
            // One editor at a time: a second one would silently discard the
            // other's typed data on save/cancel.
            onEdit={(next) => {
              if (!adding && editing == null) {
                setEditing(next);
              }
            }}
          />
        ),
      )}

      {adding ? (
        <View style={styles.formWrap}>
          <DebtForm initialDebt={null} onSave={handleSave} onCancel={closeForm} />
          {saveError}
        </View>
      ) : (
        editing == null && (
          <Pressable
            accessibilityRole="button"
            onPress={() => setAdding(true)}
            style={({ pressed }) => [
              styles.addButton,
              { borderColor: theme.backgroundSelected },
              pressed && styles.pressed,
            ]}>
            <ThemedText type="smallBold">{t('hierarchy.debts.add')}</ThemedText>
          </Pressable>
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
  },
  headline: {
    padding: Spacing.three,
    borderRadius: Radius.card,
  },
  addButton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: Radius.control,
    paddingVertical: Spacing.two,
    minHeight: 44,
  },
  formWrap: {
    gap: Spacing.two,
  },
  errorText: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
