import { describe, expect, it } from 'vitest';

import {
  DEFAULT_DASHBOARD_LAYOUT,
  DASHBOARD_SECTION_IDS,
  moveDashboardSection,
  normalizeDashboardLayout,
  reorderDashboardSection,
  toggleDashboardSectionHidden,
  visibleDashboardSections,
} from './dashboard-layout';

describe('normalizeDashboardLayout', () => {
  it('returns the default for junk input', () => {
    expect(normalizeDashboardLayout(null)).toEqual(DEFAULT_DASHBOARD_LAYOUT);
    expect(normalizeDashboardLayout('nope')).toEqual(DEFAULT_DASHBOARD_LAYOUT);
    expect(normalizeDashboardLayout({})).toEqual(DEFAULT_DASHBOARD_LAYOUT);
  });

  it('expands legacy analysis, drops unknown ids, and forces remaining first', () => {
    const layout = normalizeDashboardLayout({
      order: ['analysis', 'bogus', 'budgetVsReal', 'remaining'],
      hidden: ['remaining', 'bogus', 'analysis'],
    });
    expect(layout.order[0]).toBe('remaining');
    expect(layout.order).toContain('totals');
    expect(layout.order).toContain('expenseShare');
    expect(layout.order).not.toContain('bogus' as never);
    expect(layout.order).not.toContain('analysis' as never);
    expect(layout.hidden).toEqual(
      expect.arrayContaining(['accumulated', 'expenseShare', 'monthGallery', 'charts']),
    );
    expect(layout.order).toHaveLength(DASHBOARD_SECTION_IDS.length);
  });

  it('dedupes order and hidden', () => {
    const layout = normalizeDashboardLayout({
      order: ['remaining', 'totals', 'totals', 'expenseShare'],
      hidden: ['totals', 'totals'],
    });
    expect(layout.order.filter((id) => id === 'totals')).toHaveLength(1);
    expect(layout.hidden).toEqual(['totals']);
  });

  it('keeps charts hidden by default when hidden is omitted', () => {
    expect(normalizeDashboardLayout({ order: ['remaining', 'totals'] }).hidden).toEqual(['charts']);
  });
});

describe('visibleDashboardSections', () => {
  it('filters hidden while keeping order', () => {
    const layout = normalizeDashboardLayout({
      order: ['remaining', 'expenseShare', 'totals'],
      hidden: ['totals', 'charts'],
    });
    expect(visibleDashboardSections(layout)[0]).toBe('remaining');
    expect(visibleDashboardSections(layout)).toContain('expenseShare');
    expect(visibleDashboardSections(layout)).not.toContain('totals');
    expect(visibleDashboardSections(layout)).not.toContain('charts');
  });
});

describe('toggleDashboardSectionHidden', () => {
  it('ignores remaining and toggles others', () => {
    const base = DEFAULT_DASHBOARD_LAYOUT;
    expect(toggleDashboardSectionHidden(base, 'remaining', true).hidden).toEqual(['charts']);
    const hidden = toggleDashboardSectionHidden(base, 'expenseShare', true);
    expect(hidden.hidden).toEqual(expect.arrayContaining(['charts', 'expenseShare']));
    expect(toggleDashboardSectionHidden(hidden, 'expenseShare', false).hidden).toEqual(['charts']);
  });
});

describe('moveDashboardSection', () => {
  it('swaps neighbors below remaining and no-ops at edges', () => {
    const base = DEFAULT_DASHBOARD_LAYOUT;
    expect(moveDashboardSection(base, 'remaining', 'down')).toEqual(base);

    const upTotals = moveDashboardSection(base, 'totals', 'up');
    expect(upTotals).toEqual(base);

    const downTotals = moveDashboardSection(base, 'totals', 'down');
    expect(downTotals.order.indexOf('totals')).toBe(base.order.indexOf('totals') + 1);
    expect(downTotals.order[0]).toBe('remaining');
  });
});

describe('reorderDashboardSection', () => {
  it('moves an id to a new index without displacing remaining', () => {
    const base = DEFAULT_DASHBOARD_LAYOUT;
    const next = reorderDashboardSection(base, 'expenseShare', 1);
    expect(next.order[0]).toBe('remaining');
    expect(next.order[1]).toBe('expenseShare');
    expect(reorderDashboardSection(base, 'remaining', 3)).toEqual(base);
    expect(reorderDashboardSection(base, 'totals', 0).order[1]).toBe('totals');
  });
});
