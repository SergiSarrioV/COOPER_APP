import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import {
  accumulatedBalanceCents,
  accumulatedSeries,
  autoBudgetPlan,
  autoConfigFor,
  availableMonthKeys,
  buildWaterfall,
  closeOf,
  expenseShares,
  isMonthClosable,
  lastDayOfMonthISO,
  mergeBudgets,
  monthKeyOf,
  monthlySeries,
  pendingCloseMonthKey,
  periodRange,
  summarizeMonth,
  summarizeRange,
  type AccumulatedPoint,
  type AutoBudgetConfig,
  type AutoBudgetPlan,
  type Budget,
  type ExpenseShare,
  type Granularity,
  type MonthClose,
  type MonthSummary,
  type MonthTotals,
  type Movement,
  type PeriodSummary,
  type Waterfall,
} from '@/core/finance';
import { activeDebts, monthsSinceUpdate } from '@/core/debts';
import { goalsSummary, type Goal, type GoalsSummary } from '@/core/goals';
import {
  deriveProfile,
  resolveSalary,
  savingsGoalForSalary,
  type DerivedProfile,
  type ResolvedSalaryOrigin,
} from '@/core/hierarchy';
import { loadDebts } from '@/data/debts-repository';
import { loadGoals } from '@/data/goals-repository';
import {
  createMovementId,
  loadAutoBudgetConfigs,
  loadBudgets,
  loadMonthCloses,
  loadMovements,
  loadRecurring,
  saveAutoBudgetConfig,
  saveMonthClose,
  saveMovement,
  setBudget,
  syncRecurringMovements,
} from '@/data/finance-repository';
import { loadFinancialSnapshot } from '@/data/hierarchy-repository';
import { clampDayToMonth, todayISO } from '@/utils/dates';

/** The slice of the measured profile the salary cascade reads. */
type SalaryProfile = Pick<DerivedProfile, 'salaryCents' | 'salarySource'>;
const EMPTY_SALARY_PROFILE: SalaryProfile = { salaryCents: null, salarySource: null };

export interface UseDashboardResult {
  loading: boolean;
  /** Selector months, most recent first: the 6 latest with movements (plus
   * the selected one while an older month is open via the calendar). */
  months: string[];
  monthKey: string;
  setMonthKey: (monthKey: string) => void;
  /** Anchor day of the period drill-down (ISO `YYYY-MM-DD`). */
  dateISO: string;
  /** Selects a day and follows it with the month. */
  setDateISO: (dateISO: string) => void;
  /** Day / week / month zoom of the top indicators. */
  granularity: Granularity;
  setGranularity: (granularity: Granularity) => void;
  /** Totals of the selected day/week (read when granularity ≠ month). */
  period: PeriodSummary;
  summary: MonthSummary;
  /** True when the selected month has no movements at all. */
  isEmptyMonth: boolean;
  /** Last 6 months ending at the selected one (columns chart + gallery). */
  series: MonthTotals[];
  /**
   * Running "how much money do I have" at the end of the selected month:
   * every past month's leftover chained forward, Σ(income − expense). Unlike
   * `summary.remainingCents` (this month alone) it accumulates across months.
   */
  accumulatedCents: number;
  /** Accumulated running balance per month, aligned to `series` (the gallery). */
  accumulated: AccumulatedPoint[];
  /** Money evolution of the selected month. */
  waterfall: Waterfall;
  /** Expense distribution of the selected month (segmented "donut"). */
  shares: ExpenseShare[];
  /** Monthly savings goal from the app-wide salary cascade (typed → derived
   * profile → the SELECTED month's registered nómina); null while no salary
   * is known any way. */
  savingsGoalCents: number | null;
  /** Where a NON-TYPED goal salary came from ('closes' / 'recurring' /
   * 'registered'); null when manual (or no goal). The card states it —
   * never a number without its origin. */
  savingsGoalSource: ResolvedSalaryOrigin | null;
  /** Aggregate of the Escalera's personal goals (the pager's second card). */
  personalGoals: GoalsSummary;
  /** Active debts whose typed outstanding is a month or more old — the
   * monthly check reminds the user to refresh them in the Escalera. */
  staleDebtCount: number;
  saveBudget: (categoryId: string, amountCents: number | null) => Promise<void>;
  /** The month's 50/30/20 derivation: computed rows, salary origin and the
   * soft warnings. Already merged into `summary`'s budget columns. */
  autoPlan: AutoBudgetPlan;
  /** Auto filter in force for the selected month (manual-overridden ids
   * included — this is the selection, not the effective plan). */
  autoCategoryIds: string[];
  /** Saves the filter for the selected month onward (earlier months keep
   * whatever selection they had — the per-month memory). */
  setAutoCategoryIds: (categoryIds: string[]) => Promise<void>;
  /** Close record of the selected month, or null while it is open. */
  monthClose: MonthClose | null;
  /** True when the selected month is over and can be closed. */
  isClosable: boolean;
  /** Previous month while it has movements and no close — the banner's key. */
  pendingCloseKey: string | null;
  /**
   * Closes the selected month. A positive `setAsideCents` first logs a saving
   * movement dated on the month's last day, so the money lands in the month
   * it belongs to.
   */
  closeMonth: (setAsideCents: number, concept: string) => Promise<void>;
}

/** Dashboard data, reloaded every time the screen gains focus. */
export function useDashboard(): UseDashboardResult {
  const today = todayISO();
  const currentMonthKey = monthKeyOf(today);

  const [movements, setMovements] = useState<Movement[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [autoConfigs, setAutoConfigs] = useState<AutoBudgetConfig[]>([]);
  const [monthCloses, setMonthCloses] = useState<MonthClose[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [manualSalaryCents, setManualSalaryCents] = useState<number | null>(null);
  const [salaryProfile, setSalaryProfile] = useState<SalaryProfile>(EMPTY_SALARY_PROFILE);
  const [staleDebtCount, setStaleDebtCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [monthKey, setMonthKeyState] = useState(currentMonthKey);
  const [dateISO, setDateISOState] = useState(today);
  const [granularity, setGranularity] = useState<Granularity>('month');

  // Day and month move together: picking a date follows it with the month;
  // picking a month keeps the same day of month (clamped to its length).
  const setDateISO = useCallback((next: string) => {
    setDateISOState(next);
    setMonthKeyState(monthKeyOf(next));
  }, []);

  const setMonthKey = useCallback(
    (nextMonthKey: string) => {
      setMonthKeyState(nextMonthKey);
      setDateISOState(clampDayToMonth(nextMonthKey, Number(dateISO.slice(8, 10))));
    },
    [dateISO],
  );

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      // Materialize any recurring movements due before reading the log.
      syncRecurringMovements()
        .catch(() => {})
        .then(() =>
          Promise.all([
            loadMovements(),
            loadBudgets(),
            loadFinancialSnapshot(),
            loadMonthCloses(),
            // Read-only: null (unmigrated) counts as no debts — the Escalera
            // owns the migration.
            loadDebts(),
            loadRecurring(),
            loadAutoBudgetConfigs(),
            // Read-only too: the goals live in the Escalera; the pager's
            // second card only summarizes them.
            loadGoals(),
          ]),
        )
        .then(
          ([
            storedMovements,
            storedBudgets,
            snapshot,
            storedCloses,
            storedDebts,
            recurring,
            storedAutoConfigs,
            storedGoals,
          ]) => {
            if (!cancelled) {
              setMovements(storedMovements);
              setBudgets(storedBudgets);
              setAutoConfigs(storedAutoConfigs);
              setGoals(storedGoals);
              setMonthCloses(storedCloses);
              setManualSalaryCents(snapshot?.monthlySalaryCents ?? null);
              setSalaryProfile(
                deriveProfile(storedCloses, storedMovements, recurring, monthKeyOf(today)),
              );
              setStaleDebtCount(
                activeDebts(storedDebts ?? []).filter((debt) => monthsSinceUpdate(debt, today) >= 1)
                  .length,
              );
            }
          },
        )
        .finally(() => {
          if (!cancelled) {
            setLoading(false);
          }
        });
      return () => {
        cancelled = true;
      };
      // `today` feeds the staleness cut-off; refetch if the day flips.
    }, [today]),
  );

  const months = useMemo(() => {
    const recent = availableMonthKeys(movements, currentMonthKey);
    // A month reached through the calendar can predate the capped list;
    // keep it visible as a chip while it is the selected one.
    return recent.includes(monthKey) ? recent : [...recent, monthKey].sort().reverse();
  }, [movements, currentMonthKey, monthKey]);

  // The 50/30/20 derivation: the filter in force for the month (inherited
  // when it has no entry of its own), the plan it derives, and the effective
  // budgets the summary reads — stored (manual) rows always win.
  const autoCategoryIds = useMemo(
    () => autoConfigFor(autoConfigs, monthKey)?.categoryIds ?? [],
    [autoConfigs, monthKey],
  );

  // Stable salary (typed, else the measured profile) — the auto-budget's
  // fallback until the month registers its own nómina (the engine reads the
  // registered one first itself).
  const stableSalaryCents = manualSalaryCents ?? salaryProfile.salaryCents;

  const autoPlan = useMemo(
    () =>
      autoBudgetPlan({
        movements,
        budgets,
        monthKey,
        autoCategoryIds,
        fallbackSalaryCents: stableSalaryCents,
      }),
    [movements, budgets, monthKey, autoCategoryIds, stableSalaryCents],
  );

  const effectiveBudgets = useMemo(() => mergeBudgets(budgets, autoPlan), [budgets, autoPlan]);

  const summary = useMemo(
    () => summarizeMonth(movements, effectiveBudgets, monthKey),
    [movements, effectiveBudgets, monthKey],
  );

  const period = useMemo(
    () => summarizeRange(movements, periodRange(dateISO, granularity)),
    [movements, dateISO, granularity],
  );

  const isEmptyMonth = useMemo(
    () => !movements.some((movement) => monthKeyOf(movement.dateISO) === monthKey),
    [movements, monthKey],
  );

  const series = useMemo(() => monthlySeries(movements, monthKey, 6), [movements, monthKey]);

  const accumulatedCents = useMemo(
    () => accumulatedBalanceCents(movements, monthKey),
    [movements, monthKey],
  );

  const accumulated = useMemo(
    () => accumulatedSeries(movements, monthKey, 6),
    [movements, monthKey],
  );

  const waterfall = useMemo(() => buildWaterfall(summary), [summary]);

  const shares = useMemo(() => expenseShares(summary), [summary]);

  // The goal reads the app-wide cascade, anchored to the SELECTED month for
  // the registered fallback — the same nómina the auto-budget plans with.
  const goalSalary = useMemo(
    () => resolveSalary(manualSalaryCents, salaryProfile, movements, monthKey),
    [manualSalaryCents, salaryProfile, movements, monthKey],
  );

  const savingsGoalCents = useMemo(
    () => savingsGoalForSalary(goalSalary.salaryCents)?.monthlyCents ?? null,
    [goalSalary],
  );

  const personalGoals = useMemo(() => goalsSummary(goals), [goals]);

  const saveBudget = useCallback(
    async (categoryId: string, amountCents: number | null) => {
      await setBudget(monthKey, categoryId, amountCents);
      setBudgets(await loadBudgets());
    },
    [monthKey],
  );

  const setAutoCategoryIds = useCallback(
    async (categoryIds: string[]) => {
      await saveAutoBudgetConfig({ monthKey, categoryIds });
      setAutoConfigs(await loadAutoBudgetConfigs());
    },
    [monthKey],
  );

  const monthClose = useMemo(() => closeOf(monthCloses, monthKey), [monthCloses, monthKey]);

  const isClosable = isMonthClosable(monthKey, currentMonthKey);

  const pendingCloseKey = useMemo(
    () => pendingCloseMonthKey(monthCloses, movements, currentMonthKey),
    [monthCloses, movements, currentMonthKey],
  );

  const closeMonth = useCallback(
    async (setAsideCents: number, concept: string) => {
      let movementId: string | null = null;
      if (setAsideCents > 0) {
        movementId = createMovementId();
        await saveMovement({
          id: movementId,
          dateISO: lastDayOfMonthISO(monthKey),
          type: 'saving',
          categoryId: 'ahorro',
          concept,
          amountCents: setAsideCents,
          status: 'paid',
        });
      }
      await saveMonthClose({
        monthKey,
        closedAt: new Date().toISOString(),
        savedCents: Math.max(0, setAsideCents),
        movementId,
      });
      // Freeze the month's auto budgets as stored rows: a closed month's
      // history must not reshape itself when a later salary or median moves.
      // Sequential on purpose — setBudget rewrites the whole array each time.
      for (const row of autoPlan.budgets) {
        await setBudget(row.monthKey, row.categoryId, row.amountCents);
      }
      const [storedMovements, storedBudgets, storedCloses, snapshot, recurring] =
        await Promise.all([
          loadMovements(),
          loadBudgets(),
          loadMonthCloses(),
          loadFinancialSnapshot(),
          loadRecurring(),
        ]);
      setMovements(storedMovements);
      setBudgets(storedBudgets);
      setMonthCloses(storedCloses);
      // The derived salary moves AT the closing ritual, and the Check that
      // closes is inline (no blur/refocus) — recompute here or the goal
      // card keeps the pre-close figure and origin.
      setManualSalaryCents(snapshot?.monthlySalaryCents ?? null);
      setSalaryProfile(deriveProfile(storedCloses, storedMovements, recurring, currentMonthKey));
    },
    [monthKey, currentMonthKey, autoPlan],
  );

  return {
    loading,
    months,
    monthKey,
    setMonthKey,
    dateISO,
    setDateISO,
    granularity,
    setGranularity,
    period,
    summary,
    isEmptyMonth,
    series,
    accumulatedCents,
    accumulated,
    waterfall,
    shares,
    savingsGoalCents,
    savingsGoalSource: goalSalary.origin,
    personalGoals,
    staleDebtCount,
    saveBudget,
    autoPlan,
    autoCategoryIds,
    setAutoCategoryIds,
    monthClose,
    isClosable,
    pendingCloseKey,
    closeMonth,
  };
}
