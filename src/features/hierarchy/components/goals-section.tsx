import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import {
  activeGoals,
  overAssignedCents,
  unassignedSavingsCents,
  type Goal,
} from '@/core/goals';
import { useCurrency } from '@/hooks/use-currency';
import { useTheme } from '@/hooks/use-theme';
import { formatCentsAsCurrency } from '@/utils/money';

import { GoalForm } from './goal-form';
import { GoalRow } from './goal-row';

export type GoalsSectionProps = ViewProps & {
  goals: Goal[];
  /** Liquid savings pot the goals partition (the ladder's effective savings). */
  savingsPoolCents: number;
  /** True while the emergency-fund level is not completed — the goals then
   * share the pot with the safety base, and the section says so. */
  emergencyIncomplete: boolean;
  onSaveGoal: (goal: Goal) => Promise<void>;
  onRemoveGoal: (id: string) => Promise<void>;
};

/** Newest edits first — the list mirrors what the user just touched. */
function sortByUpdatedAtDesc(goals: Goal[]): Goal[] {
  return [...goals].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/**
 * The personal goals inside the Escalera: envelopes over the single savings
 * pot. The headline shows what remains unassigned, warns (softly, never
 * blocking) when assignments exceed the pot or when the goals share it with
 * an unfinished emergency fund, and hosts the inline add/edit form.
 * Achieved goals archive into a dimmed sublist instead of disappearing.
 */
export function GoalsSection({
  goals,
  savingsPoolCents,
  emergencyIncomplete,
  onSaveGoal,
  onRemoveGoal,
  style,
  ...rest
}: GoalsSectionProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();
  const [editing, setEditing] = useState<Goal | null>(null);
  const [adding, setAdding] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const active = sortByUpdatedAtDesc(activeGoals(goals));
  const achieved = sortByUpdatedAtDesc(goals.filter((goal) => goal.achieved));
  const unassigned = unassignedSavingsCents(goals, savingsPoolCents);
  const overAssigned = overAssignedCents(goals, savingsPoolCents);
  // What the open editor may still assign: the pot minus every OTHER active
  // goal (the edited goal's own slice counts as released while editing).
  const availableCents = unassignedSavingsCents(
    goals.filter((goal) => goal.id !== editing?.id),
    savingsPoolCents,
  );

  const closeForm = () => {
    setEditing(null);
    setAdding(false);
    setSaveFailed(false);
  };

  // Same failure idiom as the debts section: keep the form open so no typed
  // data is lost, and announce the error for screen readers.
  const failSave = () => {
    setSaveFailed(true);
    AccessibilityInfo.announceForAccessibility(t('hierarchy.form.errors.saveFailed'));
  };

  const handleSave = async (goal: Goal) => {
    try {
      await onSaveGoal(goal);
      closeForm();
    } catch {
      failSave();
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await onRemoveGoal(id);
      closeForm();
    } catch {
      failSave();
    }
  };

  // Archiving from the row is a save (achieved: true), not a delete.
  const handleAchieve = async (goal: Goal) => {
    try {
      await onSaveGoal({ ...goal, achieved: true, updatedAt: new Date().toISOString() });
      setSaveFailed(false);
    } catch {
      failSave();
    }
  };

  // One editor at a time: a second one would silently discard the other's
  // typed data on save/cancel.
  const openEditor = (goal: Goal) => {
    if (!adding && editing == null) {
      setEditing(goal);
    }
  };

  const saveError = saveFailed ? (
    <ThemedText type="small" themeColor="danger" style={styles.errorText}>
      {t('hierarchy.form.errors.saveFailed')}
    </ThemedText>
  ) : null;

  const form = (goal: Goal | null) => (
    <View style={styles.formWrap}>
      <GoalForm
        initialGoal={goal}
        availableCents={availableCents}
        onSave={handleSave}
        onCancel={closeForm}
        onDelete={goal != null ? handleDelete : undefined}
      />
      {saveError}
    </View>
  );

  if (goals.length === 0) {
    return (
      <View style={[styles.container, style]} {...rest}>
        {adding ? (
          form(null)
        ) : (
          <ThemedView type="backgroundElement" style={styles.emptyCard}>
            <ThemedText type="smallBold">{t('hierarchy.personalGoals.empty.title')}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t('hierarchy.personalGoals.empty.body')}
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              onPress={() => setAdding(true)}
              style={({ pressed }) => [
                styles.ctaButton,
                { backgroundColor: theme.accent },
                pressed && styles.pressed,
              ]}>
              <ThemedText type="smallBold" themeColor="onAccent">
                {t('hierarchy.personalGoals.empty.cta')}
              </ThemedText>
            </Pressable>
          </ThemedView>
        )}
      </View>
    );
  }

  const showHeadline =
    (active.length > 0 && savingsPoolCents > 0) ||
    overAssigned > 0 ||
    (active.length > 0 && emergencyIncomplete);

  return (
    <View style={[styles.container, style]} {...rest}>
      {showHeadline && (
        <ThemedView type="backgroundElement" style={styles.headline}>
          {active.length > 0 && savingsPoolCents > 0 && (
            <ThemedText type="smallBold">
              {t('hierarchy.personalGoals.unassigned', {
                amount: formatCentsAsCurrency(unassigned, i18n.language, currency),
              })}
            </ThemedText>
          )}
          {overAssigned > 0 && (
            <ThemedText type="small" themeColor="danger">
              {t('hierarchy.personalGoals.overAssigned', {
                amount: formatCentsAsCurrency(overAssigned, i18n.language, currency),
              })}
            </ThemedText>
          )}
          {active.length > 0 && emergencyIncomplete && (
            <ThemedText type="small" themeColor="textSecondary">
              {t('hierarchy.personalGoals.sharedPool')}
            </ThemedText>
          )}
        </ThemedView>
      )}

      {active.map((goal) =>
        editing?.id === goal.id ? (
          <View key={goal.id}>{form(editing)}</View>
        ) : (
          <GoalRow key={goal.id} goal={goal} onEdit={openEditor} onAchieve={handleAchieve} />
        ),
      )}

      {/* Archiving from a row has no form to host the error message. */}
      {!adding && editing == null && saveError}

      {adding ? (
        form(null)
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
            <ThemedText type="smallBold">{t('hierarchy.personalGoals.add')}</ThemedText>
          </Pressable>
        )
      )}

      {achieved.length > 0 && (
        <View style={styles.achievedBlock}>
          <ThemedText type="small" themeColor="textSecondary">
            {t('hierarchy.personalGoals.achievedTitle')}
          </ThemedText>
          {achieved.map((goal) =>
            editing?.id === goal.id ? (
              <View key={goal.id}>{form(editing)}</View>
            ) : (
              <Pressable
                key={goal.id}
                accessibilityRole="button"
                accessibilityLabel={`${goal.name}. ${t('hierarchy.personalGoals.achievedChip')}`}
                accessibilityHint={t('hierarchy.personalGoals.editHint')}
                onPress={() => openEditor(goal)}
                style={({ pressed }) => pressed && styles.pressed}>
                <ThemedView type="backgroundElement" style={[styles.achievedRow, styles.dimmed]}>
                  <ThemedText
                    type="small"
                    themeColor="textSecondary"
                    numberOfLines={1}
                    style={styles.achievedName}>
                    {goal.name}
                  </ThemedText>
                  <View style={[styles.chip, { backgroundColor: theme.backgroundSelected }]}>
                    <ThemedText type="small" themeColor="textSecondary">
                      {t('hierarchy.personalGoals.achievedChip')}
                    </ThemedText>
                  </View>
                </ThemedView>
              </Pressable>
            ),
          )}
        </View>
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
    gap: Spacing.one,
  },
  emptyCard: {
    padding: Spacing.three,
    borderRadius: Radius.card,
    gap: Spacing.two,
  },
  ctaButton: {
    alignSelf: 'flex-start',
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    minHeight: 44,
    justifyContent: 'center',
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
  achievedBlock: {
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  achievedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.card,
    minHeight: 44,
  },
  dimmed: {
    opacity: 0.65,
  },
  achievedName: {
    flex: 1,
  },
  chip: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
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
