/**
 * Keeps the iOS home-screen widget in sync with the finance store.
 *
 * There is no central movements store — each screen reads the repositories
 * on focus — so instead of instrumenting every write path, the sync
 * re-publishes the current month's summary at the moments that matter for a
 * widget: when the app becomes ready (cold start / fresh install) and every
 * time it leaves the foreground — the only moment the user can be looking at
 * the home screen again. Currency, language or theme changes re-publish
 * immediately (they are dependencies of the effect); the theme lets the
 * widget match the app's light/dark on the home screen.
 *
 * The payload feeds every widget family: the small/medium glance (money left,
 * totals, budget) plus the large and lock-screen extras — accumulated wealth,
 * the monthly Check, the Escalera's current level, the personal-goals
 * aggregate and the expense split. The ladder reuses the SAME shared builder
 * as the Escalera screen (core/hierarchy/build-evaluation) so the two never
 * disagree; the goals aggregate reuses the same `goalsSummary` as its card.
 */

import { useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Platform } from 'react-native';

import { ChartPalette, ChartPaletteOthersHex } from '@/constants/theme';
import { starterCushionTargetCents } from '@/core/currency';
import {
  expensiveDebtProgress,
  expensiveOutstandingCents,
  type Debt,
} from '@/core/debts';
import {
  accumulatedBalanceCents,
  expenseShares,
  monthKeyOf,
  pendingCloseMonthKey,
  summarizeMonth,
} from '@/core/finance';
import { goalsLevelProgress, goalsSummary, type Goal } from '@/core/goals';
import { buildHierarchy, type HierarchyEvaluation } from '@/core/hierarchy';
import { isFeatureLocked } from '@/core/pro';
import { buildWidgetSummary, type WidgetLadder } from '@/core/widget';
import { ensureDebtsStore } from '@/data/debts-repository';
import {
  loadBudgets,
  loadMonthCloses,
  loadMovements,
  loadRecurring,
} from '@/data/finance-repository';
import { loadGoals } from '@/data/goals-repository';
import { loadFinancialSnapshot } from '@/data/hierarchy-repository';
import { publishWidgetSummary } from '@/data/widget-repository';
import { useEntitlement } from '@/hooks/use-entitlement';
import { useSettings } from '@/hooks/use-settings';
import { formatMonthKey, todayISO } from '@/utils/dates';
import { formatCentsAsCurrency } from '@/utils/money';

/** Mounted once in the app shell; renders nothing. */
export function useWidgetSync(): void {
  const { settings, ready } = useSettings();
  const { t, i18n } = useTranslation();
  const { isPro } = useEntitlement();

  const publish = useCallback(() => {
    const monthKey = monthKeyOf(todayISO());
    // The large widget's rich content (accumulated wealth, Check, Escalera,
    // goals, expense split) is Pro; a free user gets only the basic glance
    // (remaining, totals, budget) that the small/medium widget already shows.
    const widgetLocked = isFeatureLocked('largeWidgets', isPro);
    const languageTag = i18n.language;
    const currency = settings.currency;
    const theme = settings.themeMode;
    const formatCents = (cents: number) => formatCentsAsCurrency(cents, languageTag, currency);

    const ladderPayload = (evaluation: HierarchyEvaluation): WidgetLadder => {
      const level =
        evaluation.levels.find((candidate) => candidate.id === evaluation.currentLevelId) ??
        evaluation.levels[0];
      return {
        levelIndex: level.index,
        levelName: t(`hierarchy.levels.${level.id}.name`),
        progress: level.progress,
        caption: t('widget.ladder.caption', {
          index: level.index,
          total: evaluation.levels.length,
        }),
      };
    };

    return Promise.all([
      loadMovements(),
      loadBudgets(),
      loadMonthCloses(),
      loadRecurring(),
      // Defensive like the Escalera screen: a failed goals/debts load must
      // leave the rest of the widget intact, never blank it.
      loadGoals().catch((): Goal[] => []),
      loadFinancialSnapshot(),
    ])
      .then(async ([movements, budgets, closes, recurring, goals, snapshot]) => {
        const debts = await ensureDebtsStore(snapshot).catch((): Debt[] => []);
        const summary = summarizeMonth(movements, budgets, monthKey);

        // Ladder: the exact same derivation as the Escalera screen.
        const built = buildHierarchy({
          snapshot,
          movements,
          closes,
          recurring,
          monthKey,
          starterCushionTargetCents: starterCushionTargetCents(currency),
          expensiveDebtCents: expensiveOutstandingCents(debts),
          expensiveDebtProgress: expensiveDebtProgress(debts),
          goalsProgress: goalsLevelProgress(goals),
        });
        const ladder = built.evaluation ? ladderPayload(built.evaluation) : null;

        // Goals: same population and math as the level-5 aggregate card.
        const goalsAggregate = goalsSummary(goals);
        const goalsPayload =
          goalsAggregate.ratio == null
            ? null
            : {
                ratio: goalsAggregate.ratio,
                caption: t('widget.goals.caption', {
                  covered: formatCents(goalsAggregate.coveredCents),
                  target: formatCents(goalsAggregate.targetCents),
                }),
              };

        // Check: pending payments + over-budget categories (both already in
        // the month summary). Null when there is nothing to flag.
        const pendingCount = summary.pending.count;
        const overBudgetCount = summary.overBudgetCategoryIds.length;
        const check =
          pendingCount === 0 && overBudgetCount === 0
            ? null
            : {
                pendingCount,
                overBudgetCount,
                pendingLabel:
                  pendingCount === 0 ? null : t('widget.check.pending', { count: pendingCount }),
                overBudgetLabel:
                  overBudgetCount === 0
                    ? null
                    : t('widget.check.overBudget', { count: overBudgetCount }),
              };

        // Expense split: same slices + palette as the Dashboard chart.
        const shares = expenseShares(summary).map((share, index) => ({
          label:
            share.id === 'others'
              ? t('dashboard.charts.others')
              : t(`finance.categories.${share.id}`),
          percent: share.percent,
          colorHex:
            share.id === 'others'
              ? ChartPaletteOthersHex
              : ChartPalette[index % ChartPalette.length],
        }));

        const pendingKey = pendingCloseMonthKey(closes, movements, monthKey);
        return buildWidgetSummary(summary, {
          monthLabel: formatMonthKey(monthKey, languageTag),
          updatedAtISO: new Date().toISOString(),
          language: languageTag,
          theme,
          labels: {
            remaining: t('widget.remaining'),
            income: t('widget.income'),
            expense: t('widget.expense'),
            saving: t('widget.saving'),
            budgetUsed: t('widget.budgetUsed'),
            accumulated: t('widget.accumulated'),
            expenseShare: t('widget.expenseShareTitle'),
            check: t('widget.check.title'),
            ladder: t('widget.ladder.title'),
            goals: t('widget.goals.title'),
          },
          pendingClose:
            pendingKey == null
              ? null
              : {
                  monthKey: pendingKey,
                  label: t('widget.pendingClose', {
                    month: formatMonthKey(pendingKey, languageTag),
                  }),
                },
          accumulatedCents: widgetLocked ? null : accumulatedBalanceCents(movements, monthKey),
          check: widgetLocked ? null : check,
          ladder: widgetLocked ? null : ladder,
          goals: widgetLocked ? null : goalsPayload,
          expenseShares: widgetLocked ? [] : shares,
          formatCents,
          formatPercent: (percent) => t('widget.budgetUsedPercent', { percent }),
        });
      })
      .then(publishWidgetSummary)
      .catch(() => {
        // A failed publish only leaves the widget one refresh behind.
      });
  }, [settings.currency, settings.themeMode, t, i18n, isPro]);

  useEffect(() => {
    if (!ready || Platform.OS !== 'ios') {
      return;
    }
    void publish();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        void publish();
      }
    });
    return () => subscription.remove();
  }, [ready, publish]);
}
