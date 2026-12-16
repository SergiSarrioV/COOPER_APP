import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import type { Debt } from '@/core/debts';
import {
  monthKeyOf,
  previousMonthKey,
  recurringInstanceId,
  summarizeMonth,
  type Budget,
  type Movement,
  type RecurringMovement,
} from '@/core/finance';
import { loadDebts } from '@/data/debts-repository';
import {
  createRecurringId,
  deleteMovement,
  loadBudgets,
  loadMovements,
  saveMovement,
  saveRecurring,
  stopRecurring,
  syncRecurringMovements,
} from '@/data/finance-repository';

export interface UseMovementsResult {
  movements: Movement[];
  /** Escalera debts, read-only (settled included so a payment to a debt
   * settled later still resolves its name). Null-unmigrated counts as none —
   * the Escalera owns the migration. */
  debts: Debt[];
  loading: boolean;
  save: (movement: Movement) => Promise<void>;
  /**
   * Saves the movement AND registers its monthly recurring template
   * ("fijo"). `endMonthKey: null` = for life. `startISO` backdates the
   * series ("empezó antes"): the months from then until the movement's are
   * filled in immediately as paid. The movement's id is assigned here.
   */
  saveWithRecurrence: (
    movement: Omit<Movement, 'id'>,
    endMonthKey: string | null,
    startISO: string | null,
  ) => Promise<void>;
  /** Ends a template from `lastMonthKey` on; existing instances stay. */
  endRecurrence: (recurringId: string, lastMonthKey: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  /**
   * Per-transaction budget validation (Notion roadmap): true when the
   * movement is an expense whose category is over budget in its month.
   */
  isOverBudget: (movement: Movement) => boolean;
}

/** Movements log, reloaded every time the screen gains focus. */
export function useMovements(): UseMovementsResult {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      // Materialize any recurring movements due before reading the log.
      syncRecurringMovements()
        .catch(() => {})
        .then(() => Promise.all([loadMovements(), loadBudgets(), loadDebts()]))
        .then(([storedMovements, storedBudgets, storedDebts]) => {
          if (!cancelled) {
            setMovements(storedMovements);
            setBudgets(storedBudgets);
            setDebts(storedDebts ?? []);
          }
        })
        .finally(() => {
          if (!cancelled) {
            setLoading(false);
          }
        });
      return () => {
        cancelled = true;
      };
    }, []),
  );

  const save = useCallback(async (movement: Movement) => {
    await saveMovement(movement);
    setMovements(await loadMovements());
  }, []);

  const saveWithRecurrence = useCallback(
    async (movement: Omit<Movement, 'id'>, endMonthKey: string | null, startISO: string | null) => {
      const seriesStartISO = startISO ?? movement.dateISO;
      const template: RecurringMovement = {
        id: createRecurringId(),
        type: movement.type,
        categoryId: movement.categoryId,
        concept: movement.concept,
        amountCents: movement.amountCents,
        startISO: seriesStartISO,
        endMonthKey,
        materializedThrough: previousMonthKey(monthKeyOf(seriesStartISO)),
        // A monthly quota is the archetypal fijo: instances inherit the link.
        ...(movement.debtId != null ? { debtId: movement.debtId } : {}),
      };
      await saveRecurring(template);
      // The movement takes its month's deterministic instance id, so the
      // sync below fills every month since the start WITHOUT duplicating it.
      await saveMovement({
        ...movement,
        id: recurringInstanceId(template.id, monthKeyOf(movement.dateISO)),
        recurringId: template.id,
      });
      await syncRecurringMovements();
      setMovements(await loadMovements());
    },
    [],
  );

  const endRecurrence = useCallback(async (recurringId: string, lastMonthKey: string) => {
    await stopRecurring(recurringId, lastMonthKey);
  }, []);

  const remove = useCallback(async (id: string) => {
    await deleteMovement(id);
    setMovements(await loadMovements());
  }, []);

  // Over-budget category sets per month, derived once per data change.
  const overBudgetByMonth = useMemo(() => {
    const map = new Map<string, Set<string>>();
    const monthKeys = new Set(movements.map((movement) => monthKeyOf(movement.dateISO)));
    for (const monthKey of monthKeys) {
      map.set(
        monthKey,
        new Set(summarizeMonth(movements, budgets, monthKey).overBudgetCategoryIds),
      );
    }
    return map;
  }, [movements, budgets]);

  const isOverBudget = useCallback(
    (movement: Movement) =>
      movement.type === 'expense' &&
      (overBudgetByMonth.get(monthKeyOf(movement.dateISO))?.has(movement.categoryId) ?? false),
    [overBudgetByMonth],
  );

  return { movements, debts, loading, save, saveWithRecurrence, endRecurrence, remove, isOverBudget };
}
