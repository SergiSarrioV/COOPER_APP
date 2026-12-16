import { useCallback, useMemo, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { activeDebts } from '@/core/debts';

import { DatePickerButton } from '@/components/date-picker-button';
import { Entrance } from '@/components/entrance';
import { MonthSelector } from '@/components/month-selector';
import { PeriodSelector } from '@/components/period-selector';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Motion, Radius, Spacing } from '@/constants/theme';
import {
  availableMonthKeys,
  monthKeyOf,
  periodRange,
  type Granularity,
  type Movement,
} from '@/core/finance';
import { createMovementId } from '@/data/finance-repository';
import { useTheme } from '@/hooks/use-theme';
import { clampDayToMonth, formatRangeLabel, todayISO } from '@/utils/dates';
import { parseQuickAddParams, type QuickAddPrefill } from '@/utils/quick-add';

import { DaySeparator } from '../components/day-separator';
import { MovementForm, type RecurrenceDraft } from '../components/movement-form';
import { MovementRow } from '../components/movement-row';
import { useMovements } from '../hooks/use-movements';

/** Flattened list model: a day heading precedes its movements. */
type ListItem =
  | { key: string; kind: 'day'; dateISO: string }
  | { key: string; kind: 'movement'; movement: Movement };

/** Movements come newest-first from the repository, so a separator goes
 * wherever the day changes between consecutive rows. */
function toListItems(movements: Movement[]): ListItem[] {
  const items: ListItem[] = [];
  let lastDateISO: string | null = null;
  for (const movement of movements) {
    if (movement.dateISO !== lastDateISO) {
      items.push({ key: `day-${movement.dateISO}`, kind: 'day', dateISO: movement.dateISO });
      lastDateISO = movement.dateISO;
    }
    items.push({ key: movement.id, kind: 'movement', movement });
  }
  return items;
}

export function RegistroScreen() {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  // `add` is a fresh nonce that opens the form; the quick-add deep link
  // (cooper://registro?...) adds prefill params alongside it.
  const params = useLocalSearchParams<{
    add?: string;
    type?: string;
    cat?: string;
    amount?: string;
    concept?: string;
  }>();
  const { add } = params;
  const { movements, debts, loading, save, saveWithRecurrence, endRecurrence, remove, isOverBudget } =
    useMovements();

  // Form offers active debts; rows resolve names from ALL of them so a
  // payment to a debt settled later keeps its label.
  const linkableDebts = useMemo(() => activeDebts(debts), [debts]);
  const debtNameById = useMemo(() => {
    const names = new Map<string, string>();
    for (const debt of debts) {
      names.set(debt.id, debt.name !== '' ? debt.name : t('hierarchy.debts.unnamed'));
    }
    return names;
  }, [debts, t]);

  const [formVisible, setFormVisible] = useState(false);
  const [editing, setEditing] = useState<Movement | null>(null);
  const [prefill, setPrefill] = useState<QuickAddPrefill | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);

  // Same drill-down as the dashboard: the log shows one day (default),
  // week or month; the anchor day is the single source of truth and the
  // month is derived from it.
  const today = todayISO();
  const currentMonthKey = monthKeyOf(today);
  const [dateISO, setDateISO] = useState(today);
  const [granularity, setGranularity] = useState<Granularity>('day');
  const monthKey = monthKeyOf(dateISO);

  // Picking a month keeps the same day of month (clamped to its length).
  const setMonthKey = useCallback(
    (nextMonthKey: string) => {
      setDateISO(clampDayToMonth(nextMonthKey, Number(dateISO.slice(8, 10))));
    },
    [dateISO],
  );

  const months = useMemo(() => {
    const recent = availableMonthKeys(movements, currentMonthKey);
    // A month reached through the calendar can predate the capped list;
    // keep it visible as a chip while it is the selected one.
    return recent.includes(monthKey) ? recent : [...recent, monthKey].sort().reverse();
  }, [movements, currentMonthKey, monthKey]);

  const range = useMemo(() => periodRange(dateISO, granularity), [dateISO, granularity]);

  const visibleMovements = useMemo(
    // ISO dates compare correctly as strings.
    () =>
      movements.filter(
        (movement) => movement.dateISO >= range.startISO && movement.dateISO <= range.endISO,
      ),
    [movements, range],
  );

  // The form opens once per "open key", consumed via a render-phase state
  // adjustment (the React-sanctioned alternative to a setState-in-effect):
  //  - the tab-bar button navigates with a fresh `add` nonce → blank form;
  //  - a quick-add deep link (cooper://registro?...) carries prefill params →
  //    prefilled form (and may add its own nonce to re-trigger identical links).
  // The key changes whenever the nonce OR the prefill changes, so both entry
  // points reopen reliably without ever looping on the fresh `prefillDraft`.
  const prefillDraft = parseQuickAddParams(params);
  const openKey =
    add != null || prefillDraft != null
      ? `${add ?? ''}|${prefillDraft != null ? JSON.stringify(prefillDraft) : ''}`
      : undefined;
  const [consumedOpen, setConsumedOpen] = useState<string | undefined>(undefined);
  if (openKey != null && openKey !== consumedOpen) {
    setConsumedOpen(openKey);
    setEditing(null);
    setPrefill(prefillDraft);
    setSaveFailed(false);
    setFormVisible(true);
  }

  if (loading) {
    return <ThemedView style={styles.container} />;
  }

  const openNew = () => {
    setEditing(null);
    setPrefill(null);
    setSaveFailed(false);
    setFormVisible(true);
  };

  const openEdit = (movement: Movement) => {
    setEditing(movement);
    setPrefill(null);
    setSaveFailed(false);
    setFormVisible(true);
  };

  const closeForm = () => {
    setEditing(null);
    setPrefill(null);
    setSaveFailed(false);
    setFormVisible(false);
  };

  const handleSave = async (draft: Omit<Movement, 'id'>, recurrence: RecurrenceDraft) => {
    try {
      if (editing == null && recurrence != null) {
        await saveWithRecurrence(draft, recurrence.endMonthKey, recurrence.startISO);
      } else {
        await save({
          ...draft,
          id: editing?.id ?? createMovementId(),
          // Editing an instance keeps its link to the template.
          recurringId: editing?.recurringId,
        });
      }
      // Follow the saved movement so it never lands outside the visible
      // period (e.g. logging yesterday's expense while viewing today).
      setDateISO(draft.dateISO);
      closeForm();
    } catch {
      setSaveFailed(true);
      AccessibilityInfo.announceForAccessibility(t('registro.form.errors.saveFailed'));
    }
  };

  const handleStopRecurrence = async () => {
    if (editing?.recurringId == null) {
      return;
    }
    try {
      await endRecurrence(editing.recurringId, monthKeyOf(editing.dateISO));
      closeForm();
    } catch {
      setSaveFailed(true);
      AccessibilityInfo.announceForAccessibility(t('registro.form.errors.saveFailed'));
    }
  };

  const handleDelete = async () => {
    if (editing == null) {
      return;
    }
    try {
      await remove(editing.id);
      closeForm();
    } catch {
      setSaveFailed(true);
      AccessibilityInfo.announceForAccessibility(t('registro.form.errors.saveFailed'));
    }
  };

  // Day is already on the calendar chip; month on the month pills. Only the
  // week range needs an extra line (it can span two months).
  const weekCaption =
    granularity === 'week'
      ? formatRangeLabel(range.startISO, range.endISO, i18n.language)
      : null;

  const header = (
    <Entrance index={0} style={styles.header}>
      <View style={styles.titleRow}>
        <ThemedText
          type="subtitle"
          style={styles.title}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}>
          {t('registro.title')}
        </ThemedText>
        <DatePickerButton dateISO={dateISO} onSelect={setDateISO} />
      </View>

      <MonthSelector months={months} selected={monthKey} onSelect={setMonthKey} />
      <PeriodSelector selected={granularity} onSelect={setGranularity} />
      {weekCaption != null && (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {weekCaption}
        </ThemedText>
      )}

      {formVisible ? (
        <Entrance style={styles.formWrap}>
          <MovementForm
            initialMovement={editing}
            prefill={prefill}
            debts={linkableDebts}
            onSave={handleSave}
            onCancel={closeForm}
            onDelete={editing != null ? handleDelete : undefined}
            onStopRecurrence={editing?.recurringId != null ? handleStopRecurrence : undefined}
          />
          {saveFailed && (
            <ThemedText type="small" themeColor="danger" style={styles.centered}>
              {t('registro.form.errors.saveFailed')}
            </ThemedText>
          )}
        </Entrance>
      ) : (
        // Secondary CTA — the shell FAB is the accent primary (MASTER: one
        // accent surface). This stays discoverable without a second orange bar.
        <Pressable
          accessibilityRole="button"
          onPress={openNew}
          style={({ pressed }) => [
            styles.addButton,
            { borderColor: theme.backgroundSelected },
            pressed && styles.pressed,
          ]}>
          <ThemedText type="smallBold">{t('registro.add')}</ThemedText>
        </Pressable>
      )}
    </Entrance>
  );

  const empty = !formVisible ? (
    <View style={styles.empty}>
      <ThemedText type="smallBold" style={styles.centered}>
        {t(movements.length === 0 ? 'registro.empty.title' : 'registro.empty.periodTitle')}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
        {t(movements.length === 0 ? 'registro.empty.body' : 'registro.empty.periodBody')}
      </ThemedText>
    </View>
  ) : null;

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <Animated.FlatList
          data={toListItems(visibleMovements)}
          keyExtractor={(item: ListItem) => item.key}
          renderItem={({ item, index }: { item: ListItem; index: number }) => (
            // Cap the stagger so rows far down the list don't feel delayed.
            <Entrance index={Math.min(index + 1, 8)}>
              {item.kind === 'day' ? (
                <DaySeparator dateISO={item.dateISO} />
              ) : (
                <MovementRow
                  movement={item.movement}
                  onPress={openEdit}
                  overBudget={isOverBudget(item.movement)}
                  // Undefined for a dangling link (debt deleted): the row
                  // simply shows no debt name.
                  debtName={
                    item.movement.debtId != null
                      ? debtNameById.get(item.movement.debtId)
                      : undefined
                  }
                />
              )}
            </Entrance>
          )}
          itemLayoutAnimation={LinearTransition.duration(Motion.enterMs)}
          ListHeaderComponent={header}
          ListEmptyComponent={empty}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
        />
      </SafeAreaView>
    </ThemedView>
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
  listContent: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.three,
  },
  header: {
    gap: Spacing.two,
    marginBottom: Spacing.one,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  title: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  formWrap: {
    gap: Spacing.two,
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
  empty: {
    gap: Spacing.one,
    paddingVertical: Spacing.five,
  },
  centered: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
