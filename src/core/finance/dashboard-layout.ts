/**
 * Panel (Dashboard) month-view layout preference — which sections appear and
 * in what order. Pure TypeScript (no React). Persistence lives in settings;
 * this module only validates and normalizes.
 *
 * `remaining` is always visible and always first: the hero is the Panel's
 * identity, not a customizable widget.
 *
 * Legacy note: Sprint 22 stored a single `analysis` bucket. Normalize expands
 * it into accumulated / expenseShare / monthGallery / charts.
 */

export const DASHBOARD_SECTION_IDS = [
  'remaining',
  'totals',
  'accumulated',
  'monthGallery',
  'savingsGoals',
  'budgetVsReal',
  'expenseShare',
  'incomeByCategory',
  'savingsByCategory',
  'monthlyCheck',
  'charts',
] as const;

export type DashboardSectionId = (typeof DASHBOARD_SECTION_IDS)[number];

/** Pieces that used to live under the old `analysis` fold. */
const LEGACY_ANALYSIS_SPLIT = [
  'accumulated',
  'expenseShare',
  'monthGallery',
  'charts',
] as const satisfies readonly DashboardSectionId[];

export interface DashboardLayout {
  /** Full permutation of every known section id. */
  order: DashboardSectionId[];
  /** Sections the user hid. Never includes `remaining`. */
  hidden: DashboardSectionId[];
}

export const DEFAULT_DASHBOARD_LAYOUT: DashboardLayout = {
  order: [...DASHBOARD_SECTION_IDS],
  /** Charts stay opt-in — the deep-dive, not the daily glance. */
  hidden: ['charts'],
};

const SECTION_SET = new Set<string>(DASHBOARD_SECTION_IDS);

function isSectionId(value: unknown): value is DashboardSectionId {
  return typeof value === 'string' && SECTION_SET.has(value);
}

/**
 * Coerce any stored/unknown value into a valid layout:
 * - legacy `analysis` expanded into its four pieces
 * - unknown ids dropped
 * - missing ids appended in default order
 * - duplicates collapsed (first wins)
 * - `remaining` forced first and never hidden
 * - fresh/empty layouts inherit default hidden (`charts`)
 */
export function normalizeDashboardLayout(raw: unknown): DashboardLayout {
  if (typeof raw !== 'object' || raw === null) {
    return {
      order: [...DEFAULT_DASHBOARD_LAYOUT.order],
      hidden: [...DEFAULT_DASHBOARD_LAYOUT.hidden],
    };
  }
  const candidate = raw as Record<string, unknown>;

  const rawOrder = Array.isArray(candidate.order) ? candidate.order : [];
  const rawHidden = Array.isArray(candidate.hidden) ? candidate.hidden : [];

  // Expand legacy `analysis` where it sat; if it was hidden, hide the split.
  const expandedOrder: unknown[] = [];
  for (const item of rawOrder) {
    if (item === 'analysis') {
      expandedOrder.push(...LEGACY_ANALYSIS_SPLIT);
    } else {
      expandedOrder.push(item);
    }
  }
  const expandedHidden: unknown[] = [];
  let legacyAnalysisHidden = false;
  for (const item of rawHidden) {
    if (item === 'analysis') {
      legacyAnalysisHidden = true;
      continue;
    }
    expandedHidden.push(item);
  }
  if (legacyAnalysisHidden) {
    expandedHidden.push(...LEGACY_ANALYSIS_SPLIT);
  }

  const seen = new Set<DashboardSectionId>();
  const order: DashboardSectionId[] = [];
  for (const item of expandedOrder) {
    if (isSectionId(item) && !seen.has(item)) {
      seen.add(item);
      order.push(item);
    }
  }
  for (const id of DASHBOARD_SECTION_IDS) {
    if (!seen.has(id)) {
      order.push(id);
    }
  }

  const withoutRemaining = order.filter((id) => id !== 'remaining');
  const normalizedOrder: DashboardSectionId[] = ['remaining', ...withoutRemaining];

  const hidden: DashboardSectionId[] = [];
  const hiddenSeen = new Set<DashboardSectionId>();
  for (const item of expandedHidden) {
    if (isSectionId(item) && item !== 'remaining' && !hiddenSeen.has(item)) {
      hiddenSeen.add(item);
      hidden.push(item);
    }
  }

  // Empty `{}` / missing hidden → default opt-out of charts. Explicit `hidden: []`
  // means the user (or reset path) cleared hides — keep it empty.
  if (!('hidden' in candidate)) {
    for (const id of DEFAULT_DASHBOARD_LAYOUT.hidden) {
      if (!hiddenSeen.has(id)) {
        hiddenSeen.add(id);
        hidden.push(id);
      }
    }
  }

  return { order: normalizedOrder, hidden };
}

/** Visible sections in display order (hidden filtered out). */
export function visibleDashboardSections(layout: DashboardLayout): DashboardSectionId[] {
  const hidden = new Set(layout.hidden);
  return layout.order.filter((id) => !hidden.has(id));
}

export function toggleDashboardSectionHidden(
  layout: DashboardLayout,
  id: DashboardSectionId,
  hidden: boolean,
): DashboardLayout {
  if (id === 'remaining') {
    return layout;
  }
  const nextHidden = new Set(layout.hidden);
  if (hidden) {
    nextHidden.add(id);
  } else {
    nextHidden.delete(id);
  }
  return normalizeDashboardLayout({
    order: layout.order,
    hidden: [...nextHidden],
  });
}

/** Move a section one slot up or down within `order` (remaining stays first). */
export function moveDashboardSection(
  layout: DashboardLayout,
  id: DashboardSectionId,
  direction: 'up' | 'down',
): DashboardLayout {
  if (id === 'remaining') {
    return layout;
  }
  const order = [...layout.order];
  const index = order.indexOf(id);
  if (index < 0) {
    return layout;
  }
  const swapWith = direction === 'up' ? index - 1 : index + 1;
  if (swapWith < 1 || swapWith >= order.length) {
    return layout;
  }
  ;[order[index], order[swapWith]] = [order[swapWith], order[index]];
  return normalizeDashboardLayout({ order, hidden: layout.hidden });
}

/**
 * Place `id` at `toIndex` in `order`. Index 0 is reserved for `remaining`;
 * dragging remaining is a no-op, and any drop onto 0 snaps to 1.
 */
export function reorderDashboardSection(
  layout: DashboardLayout,
  id: DashboardSectionId,
  toIndex: number,
): DashboardLayout {
  if (id === 'remaining') {
    return layout;
  }
  const fromIndex = layout.order.indexOf(id);
  if (fromIndex < 0) {
    return layout;
  }
  const clamped = Math.max(1, Math.min(layout.order.length - 1, Math.round(toIndex)));
  if (clamped === fromIndex) {
    return layout;
  }
  const order = layout.order.filter((sectionId) => sectionId !== id);
  order.splice(clamped, 0, id);
  return normalizeDashboardLayout({ order, hidden: layout.hidden });
}
