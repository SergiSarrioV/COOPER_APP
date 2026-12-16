/**
 * Widget summary — the data contract between the app and the iOS home-screen
 * widget (WidgetKit extension).
 *
 * The app serializes this object as JSON into the shared App Group store and
 * the Swift side only decodes and renders it. Every display string travels
 * PRE-FORMATTED (money via the injected formatter, labels via i18n), so the
 * integer-cents formatting knowledge is never reimplemented in Swift — raw
 * cents and ratios ride along only to drive bars and colors.
 *
 * Pure TypeScript: no react, react-native, or expo imports. Money is integer
 * minor units ("cents").
 */

import type { MonthSummary } from '../finance/types';

/**
 * The app's theme preference. The widget matches it on the home screen: it
 * forces its color scheme when this is 'light' or 'dark', and follows the OS
 * live when it is 'system'. Mirrors the app's `ThemeMode` (kept as a local
 * union so core/widget stays free of the data layer).
 */
export type WidgetTheme = 'light' | 'dark' | 'system';

/** One money figure: raw minor units + its localized rendering. */
export interface WidgetMetric {
  cents: number;
  formatted: string;
}

/** Month-level budget usage (mirrors the Dashboard's "Presupuesto usado"). */
export interface WidgetBudget {
  /** Raw usage percent; exceeds 100 when over budget. */
  percent: number;
  /** Localized percent label (e.g. "82 %"). */
  formatted: string;
  /** Bar fill in [0, 1], capped so over-budget bars stay full. */
  ratio: number;
  /** True when spending exceeded the budgeted total. */
  over: boolean;
}

/** Localized captions; the extension renders these verbatim. */
export interface WidgetLabels {
  remaining: string;
  income: string;
  expense: string;
  saving: string;
  budgetUsed: string;
  /** Section headers for the large family. */
  accumulated: string;
  expenseShare: string;
  check: string;
  ladder: string;
  goals: string;
}

/**
 * The monthly-close nudge: set while the previous month has movements and no
 * close record. The label travels pre-formatted ("junio de 2026 sin cerrar");
 * the extension renders it verbatim. The Swift side ALSO shows a nudge on its
 * own when the whole summary belongs to a finished month (the app was never
 * opened after the month ended, so it cannot have been closed).
 */
export interface WidgetPendingClose {
  /** `YYYY-MM` of the month waiting to be closed. */
  monthKey: string;
  label: string;
}

/**
 * The monthly Check card, condensed for the large widget. Null when there is
 * nothing to flag (no pending payment and nothing over budget). Each label is
 * null on its own when that dimension is clean, so the view hides the line.
 */
export interface WidgetCheck {
  pendingCount: number;
  overBudgetCount: number;
  /** e.g. "2 pagos pendientes"; null when nothing is pending. */
  pendingLabel: string | null;
  /** e.g. "1 categoría pasada"; null when nothing is over budget. */
  overBudgetLabel: string | null;
}

/** The Escalera's current level (the one the user should focus on now). */
export interface WidgetLadder {
  /** 1-based position of the current level (1–5). */
  levelIndex: number;
  /** Localized level name (e.g. "Fondo de emergencia"). */
  levelName: string;
  /** Current-level completion in [0, 1], or null when indeterminate. */
  progress: number | null;
  /** Pre-formatted caption (e.g. "Nivel 3 de 5"). */
  caption: string;
}

/** Personal savings goals aggregate (the level-5 metas), condensed. */
export interface WidgetGoals {
  /** Combined coverage Σ min(assigned, target) / Σ target in [0, 1], or null
   * with nothing to measure (no active goal with a target). */
  ratio: number | null;
  /** Pre-formatted caption (e.g. "Asignado 300 € de 1.000 €"). */
  caption: string;
}

/**
 * One slice of the expense-distribution bar (the Dashboard's "Reparto de
 * gastos"). The color travels as a hex string — the in-app chart uses the
 * same fixed palette identically in light and dark, so no per-appearance
 * variant is needed here.
 */
export interface WidgetExpenseShare {
  /** Localized category label (or the grouped "Otros"). */
  label: string;
  /** Rounded share of total expenses, 0–100. */
  percent: number;
  /** e.g. "#FF5C00". */
  colorHex: string;
}

/**
 * The versioned JSON payload. The Swift `WidgetSummary` Codable mirrors this
 * shape field-by-field — bump `schemaVersion` on ANY breaking change and keep
 * the decoder tolerant (it shows the placeholder on failure, never garbage).
 */
export interface WidgetSummary {
  schemaVersion: 1;
  monthKey: string;
  /** Human month, e.g. "julio de 2026". */
  monthLabel: string;
  /** Timestamp of the write, for staleness display on the Swift side. */
  updatedAtISO: string;
  /** Language the strings were formatted in ('es' | 'en'). */
  language: string;
  /** The app's theme preference; the widget matches it on the home screen. */
  theme: WidgetTheme;
  labels: WidgetLabels;
  /** Notion's "Dinero Restante": income − expense − savings. */
  remaining: WidgetMetric;
  income: WidgetMetric;
  expense: WidgetMetric;
  saving: WidgetMetric;
  /** Null when no category has a budget this month. */
  budget: WidgetBudget | null;
  /** Null when there is no month waiting to be closed. Optional in the JSON
   * so summaries written before this field decode unchanged (schema 1). */
  pendingClose: WidgetPendingClose | null;
  /**
   * Everything below feeds the large and lock-screen families and was added
   * AFTER schema 1 shipped. It stays schema 1 (not a breaking bump) because
   * the Swift decoder makes each field Optional: an older payload without them
   * decodes cleanly (the app republishes a full one on launch), and the big
   * widget just renders the blocks it actually has.
   */
  /** Accumulated wealth up to this month (patrimonio): the carried balance.
   * Null when the viewer is not Pro — the large widget's rich content is gated
   * (the Swift `accumulated` is Optional, so the block hides). */
  accumulated: WidgetMetric | null;
  /** The condensed monthly Check, or null when there is nothing to flag. */
  check: WidgetCheck | null;
  /** The Escalera's current level, or null without a financial snapshot. */
  ladder: WidgetLadder | null;
  /** Personal goals aggregate, or null when there are no measurable goals. */
  goals: WidgetGoals | null;
  /** Expense-distribution slices; empty when there is no expense this month. */
  expenseShares: WidgetExpenseShare[];
}

export interface BuildWidgetSummaryOptions {
  monthLabel: string;
  updatedAtISO: string;
  language: string;
  /** The app's theme preference ('light' | 'dark' | 'system'). */
  theme: WidgetTheme;
  labels: WidgetLabels;
  /** The monthly-close nudge, or null when nothing is waiting. */
  pendingClose: WidgetPendingClose | null;
  /** Accumulated wealth up to this month; formatted inside via formatCents.
   * Null gates the block out for a non-Pro viewer. */
  accumulatedCents: number | null;
  /** The condensed monthly Check, or null when there is nothing to flag. */
  check: WidgetCheck | null;
  /** The Escalera's current level, or null without a financial snapshot. */
  ladder: WidgetLadder | null;
  /** Personal goals aggregate, or null when there are no measurable goals. */
  goals: WidgetGoals | null;
  /** Expense-distribution slices (empty when there is no expense this month). */
  expenseShares: WidgetExpenseShare[];
  /** Formats integer minor units as a localized currency string. */
  formatCents: (cents: number) => string;
  /** Formats a whole percent (e.g. 82 → "82 %"). */
  formatPercent: (percent: number) => string;
}

/** Projects a month summary onto the widget contract. */
export function buildWidgetSummary(
  month: MonthSummary,
  options: BuildWidgetSummaryOptions,
): WidgetSummary {
  const percent = month.budgetUsage.percent;
  return {
    schemaVersion: 1,
    monthKey: month.monthKey,
    monthLabel: options.monthLabel,
    updatedAtISO: options.updatedAtISO,
    language: options.language,
    theme: options.theme,
    labels: options.labels,
    remaining: metric(month.remainingCents, options),
    income: metric(month.incomeCents, options),
    expense: metric(month.expenseCents, options),
    saving: metric(month.savingsCents, options),
    budget:
      percent == null
        ? null
        : {
            percent,
            formatted: options.formatPercent(percent),
            ratio: Math.min(1, percent / 100),
            over: percent > 100,
          },
    pendingClose: options.pendingClose,
    accumulated:
      options.accumulatedCents == null ? null : metric(options.accumulatedCents, options),
    check: options.check,
    ladder: options.ladder,
    goals: options.goals,
    expenseShares: options.expenseShares,
  };
}

function metric(cents: number, options: BuildWidgetSummaryOptions): WidgetMetric {
  return { cents, formatted: options.formatCents(cents) };
}
