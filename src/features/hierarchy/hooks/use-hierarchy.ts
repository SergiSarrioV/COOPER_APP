import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { starterCushionTargetCents } from '@/core/currency';
import {
  expensiveDebtProgress,
  expensiveOutstandingCents,
  paidSinceUpdateCents,
  type Debt,
} from '@/core/debts';
import { monthKeyOf, type MonthClose, type Movement, type RecurringMovement } from '@/core/finance';
import { goalsLevelProgress, type Goal } from '@/core/goals';
import {
  buildHierarchy,
  type DerivedProfile,
  type FinancialSnapshot,
  type HierarchyEvaluation,
  type ResolvedSalaryOrigin,
} from '@/core/hierarchy';
import { ensureDebtsStore, saveDebts } from '@/data/debts-repository';
import { loadMonthCloses, loadMovements, loadRecurring } from '@/data/finance-repository';
import { loadGoals, saveGoals } from '@/data/goals-repository';
import { loadFinancialSnapshot, saveFinancialSnapshot } from '@/data/hierarchy-repository';
import { useCurrency } from '@/hooks/use-currency';
import { todayISO } from '@/utils/dates';

export interface UseHierarchyResult {
  snapshot: FinancialSnapshot | null;
  evaluation: HierarchyEvaluation | null;
  /**
   * Net liquid savings the Registro added on top of the snapshot baseline
   * (negative when withdrawals dominate), or 0 without a snapshot. The
   * ladder evaluates baseline + this.
   */
  ledgerDeltaCents: number;
  /** The debts registry (migrated from the legacy scalar on first load). */
  debts: Debt[];
  /**
   * Per debt, the paid Registro expenses linked to it since its outstanding
   * was last typed. Informative — the typed value never changes on its own;
   * this is the figure to have in front when updating it.
   */
  paidSinceUpdateByDebt: ReadonlyMap<string, number>;
  /** The personal goals: envelopes over the single savings pot. */
  goals: Goal[];
  /**
   * Liquid savings pot the goals partition — the same effective savings the
   * ladder evaluates (baseline + ledger), or 0 without a snapshot. Exposed
   * so the UI can show unassigned/over-assigned without re-deriving it.
   */
  savingsPoolCents: number;
  /** Salary and essential expenses measured from the closed months. */
  profile: DerivedProfile;
  /** Salary the ladder evaluates: manual override, else the profile, else
   * the current month's registered nómina (the app-wide cascade). */
  resolvedSalaryCents: number | null;
  /** Origin of a NON-TYPED resolved salary; null when manual (or none).
   * The screen states it — never a number without its origin. */
  resolvedSalaryOrigin: ResolvedSalaryOrigin | null;
  /** Essential expenses the ladder evaluates: override, else the profile. */
  resolvedExpensesCents: number | null;
  loading: boolean;
  save: (next: FinancialSnapshot) => Promise<void>;
  /** Inserts or replaces one debt (matched by id). */
  saveDebt: (next: Debt) => Promise<void>;
  removeDebt: (id: string) => Promise<void>;
  /** Inserts or replaces one goal (matched by id). */
  saveGoal: (next: Goal) => Promise<void>;
  removeGoal: (id: string) => Promise<void>;
}

const EMPTY_PROFILE: DerivedProfile = {
  salaryCents: null,
  salarySource: null,
  salaryMonthCount: 0,
  essentialExpensesCents: null,
  essentialMonthCount: 0,
  investsMonthly: null,
  investsMonthCount: 0,
};

export function useHierarchy(): UseHierarchyResult {
  const [snapshot, setSnapshot] = useState<FinancialSnapshot | null>(null);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [closes, setCloses] = useState<MonthClose[]>([]);
  const [recurring, setRecurring] = useState<RecurringMovement[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);

  // Reload on every focus: savings logged in the Registro (or a monthly
  // close) must move the ladder as soon as the user comes back to it.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      Promise.all([
        loadFinancialSnapshot(),
        loadMovements(),
        loadMonthCloses(),
        loadRecurring(),
        // Defensive like the debts registry below: a failure loading the
        // goals must not blank the whole ladder — degrade to an empty list.
        loadGoals().catch((): Goal[] => []),
      ])
        // The registry migrates from the snapshot's legacy scalar on first
        // use, so it loads after (and from) the snapshot. A failure here
        // must not blank the whole ladder — degrade to an empty list.
        .then(async ([storedSnapshot, storedMovements, storedCloses, storedRecurring, storedGoals]) => {
          const storedDebts = await ensureDebtsStore(storedSnapshot).catch(() => []);
          if (!cancelled) {
            setSnapshot(storedSnapshot);
            setMovements(storedMovements);
            setCloses(storedCloses);
            setRecurring(storedRecurring);
            setDebts(storedDebts);
            setGoals(storedGoals);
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

  const { currency } = useCurrency();

  // Single source of truth for the ladder derivation, shared with the
  // home-screen widget (core/hierarchy/build-evaluation): the snapshot + the
  // Registro become the effective savings, the salary cascade and the level
  // evaluation. Debts and goals arrive pre-reduced to avoid an import cycle.
  const built = useMemo(
    () =>
      buildHierarchy({
        snapshot,
        movements,
        closes,
        recurring,
        monthKey: monthKeyOf(todayISO()),
        starterCushionTargetCents: starterCushionTargetCents(currency),
        expensiveDebtCents: expensiveOutstandingCents(debts),
        expensiveDebtProgress: expensiveDebtProgress(debts),
        goalsProgress: goalsLevelProgress(goals),
      }),
    [snapshot, movements, closes, recurring, debts, goals, currency],
  );

  // Measured while loading is true would flash "no data": keep the empty
  // profile until the stores arrived.
  const profile = loading ? EMPTY_PROFILE : built.profile;
  const evaluation = built.evaluation;
  const resolvedSalaryCents = built.resolvedSalary.salaryCents;
  const resolvedExpensesCents = built.resolvedExpensesCents;
  const ledgerDeltaCents = built.ledgerDeltaCents;

  const save = useCallback(async (next: FinancialSnapshot) => {
    await saveFinancialSnapshot(next);
    setSnapshot(next);
  }, []);

  const saveDebt = useCallback(
    async (next: Debt) => {
      const nextList = debts.some((debt) => debt.id === next.id)
        ? debts.map((debt) => (debt.id === next.id ? next : debt))
        : [...debts, next];
      await saveDebts(nextList);
      setDebts(nextList);
    },
    [debts],
  );

  const removeDebt = useCallback(
    async (id: string) => {
      const nextList = debts.filter((debt) => debt.id !== id);
      await saveDebts(nextList);
      setDebts(nextList);
    },
    [debts],
  );

  const saveGoal = useCallback(
    async (next: Goal) => {
      const nextList = goals.some((goal) => goal.id === next.id)
        ? goals.map((goal) => (goal.id === next.id ? next : goal))
        : [...goals, next];
      await saveGoals(nextList);
      setGoals(nextList);
    },
    [goals],
  );

  const removeGoal = useCallback(
    async (id: string) => {
      const nextList = goals.filter((goal) => goal.id !== id);
      await saveGoals(nextList);
      setGoals(nextList);
    },
    [goals],
  );

  const paidSinceUpdateByDebt = useMemo(
    () => new Map(debts.map((debt) => [debt.id, paidSinceUpdateCents(debt, movements)])),
    [debts, movements],
  );

  return {
    snapshot,
    evaluation,
    ledgerDeltaCents,
    debts,
    paidSinceUpdateByDebt,
    goals,
    savingsPoolCents: built.savingsPoolCents,
    profile,
    resolvedSalaryCents,
    resolvedSalaryOrigin: built.resolvedSalary.origin,
    resolvedExpensesCents,
    loading,
    save,
    saveDebt,
    removeDebt,
    saveGoal,
    removeGoal,
  };
}
