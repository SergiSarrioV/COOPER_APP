/**
 * Smoke test for the Dashboard screen — the app's home surface.
 *
 * The screen leans entirely on `useDashboard` (which hits repositories) and on
 * `useFx` (ECB rates), so both are mocked with a realistic in-memory snapshot;
 * every field the screen destructures is present (a missing one would render
 * `undefined` and crash a child). We then assert what a real user reads on the
 * month view, and that switching the period selector drives the hook.
 */

import { DEFAULT_DASHBOARD_LAYOUT } from '@/core/finance';
import { fireEvent, renderWithProviders, screen, setTestSettings } from '@/test/test-utils';

import type { UseDashboardResult } from '../hooks/use-dashboard';
import { DashboardScreen } from './dashboard-screen';

// The global reanimated mock (jest.setup) omits the `ReduceMotion` constant,
// which `category-row.tsx` reads as `ReduceMotion.System`. Re-mock locally with
// the same surface plus that constant so the real CategoryRow can mount.
jest.mock('react-native-reanimated', () => {
  const RN = require('react-native');
  const chainable: any = () =>
    new Proxy(() => chainable(), {
      get: (_t, key) => (typeof key === 'symbol' ? undefined : () => chainable()),
    });
  const Animated = {
    View: RN.View,
    ScrollView: RN.ScrollView,
    FlatList: RN.FlatList,
    Text: RN.Text,
    Image: RN.Image,
    createAnimatedComponent: (component: unknown) => component,
  };
  return {
    __esModule: true,
    default: Animated,
    FadeIn: chainable(),
    FadeInDown: chainable(),
    FadeInUp: chainable(),
    FadeOut: chainable(),
    FadeOutDown: chainable(),
    SlideInDown: chainable(),
    SlideOutDown: chainable(),
    LinearTransition: chainable(),
    Keyframe: function Keyframe() {
      return chainable();
    },
    useSharedValue: (value: unknown) => ({ value }),
    useDerivedValue: () => ({ value: undefined }),
    useAnimatedStyle: () => ({}),
    useAnimatedScrollHandler: () => () => {},
    useAnimatedRef: () => ({ current: null }),
    useAnimatedProps: () => ({}),
    useAnimatedReaction: (prepare: () => unknown, react: (a: unknown, b: unknown) => void, deps: unknown) => {
      const React = require('react');
      React.useEffect(() => {
        try {
          react(prepare(), null);
        } catch {
          /* ignore */
        }
      }, deps);
    },
    useScrollViewOffset: () => ({ value: 0 }),
    useReducedMotion: () => false,
    useFrameCallback: () => ({ setActive: () => {} }),
    withSpring: (value: unknown) => value,
    withTiming: (value: unknown) => value,
    withDelay: (_delay: unknown, value: unknown) => value,
    withSequence: (...values: unknown[]) => values[values.length - 1],
    withRepeat: (value: unknown) => value,
    interpolate: () => 0,
    interpolateColor: () => 'rgba(0,0,0,0)',
    scrollTo: () => {},
    measure: () => ({ x: 0, y: 0, width: 0, height: 0, pageX: 0, pageY: 0 }),
    runOnJS: (fn: (...args: unknown[]) => unknown) => fn,
    runOnUI: (fn: (...args: unknown[]) => unknown) => fn,
    cancelAnimation: () => {},
    Extrapolation: { CLAMP: 'clamp', EXTEND: 'extend', IDENTITY: 'identity' },
    ReduceMotion: { System: 'system', Never: 'never', Always: 'always' },
    Easing: new Proxy(
      {},
      { get: () => (...args: any[]) => (typeof args[0] === 'function' ? args[0] : (x: number) => x) },
    ),
  };
});

const mockUseDashboard = jest.fn<UseDashboardResult, []>();

jest.mock('../hooks/use-dashboard', () => ({
  __esModule: true,
  useDashboard: () => mockUseDashboard(),
}));

// The Dashboard reads the FX series for its secondary-currency subtitle; the
// converter drives the real hook. A null series keeps the subtitle hidden.
jest.mock('@/hooks/use-fx', () => ({
  __esModule: true,
  useFx: () => ({ series: null, loading: false, stale: false, manual: null, saveManual: jest.fn() }),
}));

// Entitlement + paywall are context horizontals with inert default values; stub
// them so the test controls Pro state and can observe the upsell.
const mockOpenPaywall = jest.fn();
jest.mock('@/hooks/use-paywall', () => ({
  __esModule: true,
  usePaywall: () => ({ visible: false, open: mockOpenPaywall, close: jest.fn() }),
}));

let mockIsPro = true;
jest.mock('@/hooks/use-entitlement', () => ({
  __esModule: true,
  useEntitlement: () => ({
    isPro: mockIsPro,
    ready: true,
    product: null,
    purchase: jest.fn(),
    restore: jest.fn(),
    refresh: jest.fn(),
  }),
}));

const category = (
  categoryId: string,
  actualCents: number,
  budgetCents: number | null = null,
) => ({
  categoryId,
  actualCents,
  budgetCents,
  deviationCents: budgetCents == null ? null : actualCents - budgetCents,
});

const MONTH_KEY = '2026-07';

const monthSeries = ['2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07'].map(
  (monthKey) => ({
    monthKey,
    incomeCents: 200000,
    expenseCents: 110000,
    savingsCents: 50000,
    remainingCents: 40000,
  }),
);

const accumulatedSeries = monthSeries.map((point, i) => ({
  monthKey: point.monthKey,
  netCents: 90000,
  balanceCents: 90000 * (i + 1),
}));

function dashboardResult(overrides: Partial<UseDashboardResult> = {}): UseDashboardResult {
  return {
    loading: false,
    months: ['2026-07', '2026-06', '2026-05'],
    monthKey: MONTH_KEY,
    setMonthKey: jest.fn(),
    dateISO: '2026-07-13',
    setDateISO: jest.fn(),
    granularity: 'month',
    setGranularity: jest.fn(),
    period: {
      startISO: '2026-07-13',
      endISO: '2026-07-13',
      incomeCents: 0,
      expenseCents: 4500,
      savingsCents: 0,
      remainingCents: -4500,
      expenses: [category('alimentacion', 4500)],
      movementCount: 2,
    },
    summary: {
      monthKey: MONTH_KEY,
      incomeCents: 200000,
      expenseCents: 110000,
      savingsCents: 50000,
      balanceCents: 90000,
      remainingCents: 40000,
      fixedExpenses: [category('vivienda', 80000, 100000)],
      variableExpenses: [category('ocio', 30000, 20000)],
      incomes: [category('salario', 200000)],
      savings: [category('ahorro', 50000)],
      budgetUsage: { budgetedCents: 120000, spentCents: 110000, percent: 92 },
      pending: { count: 1, amountCents: 15000 },
      overBudgetCategoryIds: ['ocio'],
    },
    isEmptyMonth: false,
    series: monthSeries,
    accumulatedCents: 540000,
    accumulated: accumulatedSeries,
    waterfall: {
      steps: [
        {
          id: 'income',
          kind: 'increase',
          deltaCents: 200000,
          levelStartCents: 0,
          levelEndCents: 200000,
        },
        {
          id: 'vivienda',
          kind: 'decrease',
          deltaCents: -80000,
          levelStartCents: 200000,
          levelEndCents: 120000,
        },
        {
          id: 'remaining',
          kind: 'total',
          deltaCents: 40000,
          levelStartCents: 0,
          levelEndCents: 40000,
        },
      ],
      minCents: 0,
      maxCents: 200000,
    },
    shares: [
      { id: 'vivienda', amountCents: 80000, percent: 73 },
      { id: 'ocio', amountCents: 30000, percent: 27 },
    ],
    savingsGoalCents: 40000,
    savingsGoalSource: null,
    personalGoals: { goals: [], coveredCents: 0, targetCents: 0, ratio: null },
    staleDebtCount: 0,
    saveBudget: jest.fn(async () => {}),
    autoPlan: {
      monthKey: MONTH_KEY,
      budgets: [],
      managedCategoryIds: [],
      salaryCents: 200000,
      salaryOrigin: 'fallback',
      exhaustedBuckets: [],
    },
    autoCategoryIds: [],
    setAutoCategoryIds: jest.fn(async () => {}),
    monthClose: null,
    isClosable: false,
    pendingCloseKey: null,
    closeMonth: jest.fn(async () => {}),
    ...overrides,
  } as UseDashboardResult;
}

describe('DashboardScreen', () => {
  beforeEach(() => {
    mockUseDashboard.mockReturnValue(dashboardResult());
    mockIsPro = true;
    mockOpenPaywall.mockClear();
  });

  it('renders the month-view header, hero and the key sections a user reads', () => {
    renderWithProviders(<DashboardScreen />);

    expect(screen.getByText('Panel')).toBeOnTheScreen();
    expect(screen.getAllByText('Dinero restante').length).toBeGreaterThan(0);
    expect(screen.getByText('Presupuesto usado')).toBeOnTheScreen();

    // Flow pieces sit in the main scroll — charts stay opt-in (hidden by default).
    expect(screen.getByText('Presupuesto vs. Real')).toBeOnTheScreen();
    expect(screen.getByText('Ingresos por categoría')).toBeOnTheScreen();
    expect(screen.getByText('Check mensual')).toBeOnTheScreen();
    expect(screen.getByText('Saldo acumulado')).toBeOnTheScreen();
    expect(screen.getByText('Reparto de gastos')).toBeOnTheScreen();
    expect(screen.getByText('Resumen mensual')).toBeOnTheScreen();
    expect(screen.queryByText('Gráficos')).toBeNull();
    expect(screen.queryByText('Análisis')).toBeNull();

    expect(screen.getAllByText(/400,00/).length).toBeGreaterThan(0);
  });

  it('switching the period selector to "Día" drives the hook', () => {
    const setGranularity = jest.fn();
    mockUseDashboard.mockReturnValue(dashboardResult({ setGranularity }));

    renderWithProviders(<DashboardScreen />);

    fireEvent.press(screen.getByText('Día'));
    expect(setGranularity).toHaveBeenCalledWith('day');
  });

  it('in day granularity shows the period drill-down, not the monthly-only sections', () => {
    mockUseDashboard.mockReturnValue(dashboardResult({ granularity: 'day' }));

    renderWithProviders(<DashboardScreen />);

    // Day view: the "Gastado" hero and the per-category breakdown.
    expect(screen.getByText('Gastado')).toBeOnTheScreen();
    expect(screen.getByText('Gastos por categoría')).toBeOnTheScreen();

    // Budgets, gallery and check are monthly concepts — absent below the month.
    expect(screen.queryByText('Presupuesto vs. Real')).toBeNull();
    expect(screen.queryByText('Check mensual')).toBeNull();
  });

  it('hides Pro surfaces for a free user and shows a single soft invite', () => {
    mockIsPro = false;
    renderWithProviders(<DashboardScreen />);

    // Free month view keeps its core: remaining hero and Budget vs. Real.
    expect(screen.getAllByText('Dinero restante').length).toBeGreaterThan(0);
    expect(screen.getByText('Presupuesto vs. Real')).toBeOnTheScreen();

    // Pro surfaces stay hidden (no stacked orange lock cards). One soft invite.
    expect(screen.queryByText('Saldo acumulado')).toBeNull();
    expect(screen.queryByText('Check mensual')).toBeNull();
    expect(screen.queryByText('Análisis avanzado')).toBeNull();
    expect(screen.getByText('Más con Pro')).toBeOnTheScreen();
    expect(screen.getAllByText('Ver COOPER Pro')).toHaveLength(1);

    // Expense split stays in the free flow; accumulated stays Pro-only.
    expect(screen.getByText('Reparto de gastos')).toBeOnTheScreen();
  });

  it('routes a free user to the paywall when tapping a Pro period (Día)', () => {
    const setGranularity = jest.fn();
    mockIsPro = false;
    mockUseDashboard.mockReturnValue(dashboardResult({ setGranularity }));

    renderWithProviders(<DashboardScreen />);

    fireEvent.press(screen.getByText('Día'));
    expect(setGranularity).not.toHaveBeenCalled();
    expect(mockOpenPaywall).toHaveBeenCalledTimes(1);
  });

  it('opens the free layout sheet from the header control', () => {
    renderWithProviders(<DashboardScreen />);

    fireEvent.press(screen.getByLabelText('Personalizar el Panel'));
    expect(screen.getByText('Personalizar Panel')).toBeOnTheScreen();
    expect(screen.getByText('Restablecer orden')).toBeOnTheScreen();
  });

  it('hides a section the user turned off in dashboardLayout', () => {
    setTestSettings({
      dashboardLayout: {
        ...DEFAULT_DASHBOARD_LAYOUT,
        hidden: ['budgetVsReal'],
      },
    });
    renderWithProviders(<DashboardScreen />);

    expect(screen.queryByText('Presupuesto vs. Real')).toBeNull();
    expect(screen.getAllByText('Dinero restante').length).toBeGreaterThan(0);
  });
});
