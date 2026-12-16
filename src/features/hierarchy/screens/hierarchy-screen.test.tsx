/**
 * Smoke test for the Escalera (savings-hierarchy) screen.
 *
 * `useHierarchy` reads the snapshot, Registro, closes, debts and goals from
 * repositories, so it is mocked. Two states matter: the cold-start empty state
 * (no snapshot yet → the "add your data" prompt) and the evaluated ladder.
 *
 * The evaluated ladder renders `LadderRing` (react-native-svg) and
 * `LevelProgressBar` (which reads `ReduceMotion.System`), so both native/anim
 * layers are mocked locally: the global reanimated mock omits `ReduceMotion`,
 * and react-native-svg is not mocked globally.
 */

import type { FinancialSnapshot, HierarchyEvaluation } from '@/core/hierarchy';
import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import type { UseHierarchyResult } from '../hooks/use-hierarchy';
import { HierarchyScreen } from './hierarchy-screen';

const mockUseHierarchy = jest.fn<UseHierarchyResult, []>();

jest.mock('../hooks/use-hierarchy', () => ({
  __esModule: true,
  useHierarchy: () => mockUseHierarchy(),
}));

// react-native-svg is not globally mocked; LadderRing draws with it. Render its
// primitives as plain views so the ring mounts without the native backend.
jest.mock('react-native-svg', () => {
  const React = require('react');
  const { View } = require('react-native');
  const stub = (props: any) => React.createElement(View, props);
  return {
    __esModule: true,
    default: stub,
    Svg: stub,
    G: stub,
    Path: stub,
    Circle: stub,
    Rect: stub,
    Line: stub,
    Text: stub,
    Defs: stub,
    LinearGradient: stub,
    Stop: stub,
  };
});

// The global reanimated mock omits `ReduceMotion`, read as `ReduceMotion.System`
// by LevelProgressBar. Mirror the global surface plus that constant.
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

const EMPTY_PROFILE = {
  salaryCents: null,
  salarySource: null,
  salaryMonthCount: 0,
  essentialExpensesCents: null,
  essentialMonthCount: 0,
  investsMonthly: null,
  investsMonthCount: 0,
};

const snapshot: FinancialSnapshot = {
  monthlyExpensesCents: 100000,
  savingsCents: 100000,
  expensiveDebtCents: 50000,
  monthlySalaryCents: 200000,
  debtMonthlyPaymentCents: 20000,
  investsMonthly: false,
  updatedAt: '2026-07-01T10:00:00.000Z',
  savingsAnchorAt: '2026-07-01T10:00:00.000Z',
};

const evaluation: HierarchyEvaluation = {
  levels: [
    { id: 'starterCushion', index: 1, state: 'completed', progress: 1, targetCents: 100000, remainingCents: 0 },
    { id: 'expensiveDebts', index: 2, state: 'current', progress: 0.5, targetCents: null, remainingCents: 50000 },
    { id: 'emergencyFund', index: 3, state: 'locked', progress: 0, targetCents: 600000, remainingCents: 600000 },
    { id: 'future', index: 4, state: 'locked', progress: null, targetCents: null, remainingCents: null },
    { id: 'goals', index: 5, state: 'locked', progress: null, targetCents: null, remainingCents: null },
  ],
  currentLevelId: 'expensiveDebts',
};

function hierarchyResult(overrides: Partial<UseHierarchyResult> = {}): UseHierarchyResult {
  return {
    snapshot,
    evaluation,
    ledgerDeltaCents: 0,
    debts: [],
    paidSinceUpdateByDebt: new Map(),
    goals: [],
    savingsPoolCents: 100000,
    profile: EMPTY_PROFILE,
    resolvedSalaryCents: 200000,
    resolvedSalaryOrigin: null,
    resolvedExpensesCents: 100000,
    loading: false,
    save: jest.fn(async () => {}),
    saveDebt: jest.fn(async () => {}),
    removeDebt: jest.fn(async () => {}),
    saveGoal: jest.fn(async () => {}),
    removeGoal: jest.fn(async () => {}),
    ...overrides,
  } as UseHierarchyResult;
}

describe('HierarchyScreen', () => {
  it('renders the evaluated ladder: title and the section headers', () => {
    mockUseHierarchy.mockReturnValue(hierarchyResult());

    renderWithProviders(<HierarchyScreen />);

    expect(screen.getByText('Escalera')).toBeOnTheScreen();

    // The section headers of the ladder screen.
    expect(screen.getByText('El camino completo')).toBeOnTheScreen();
    expect(screen.getByText('Objetivo de ahorro')).toBeOnTheScreen();
    expect(screen.getByText('Tus deudas')).toBeOnTheScreen();
    expect(screen.getByText('Tus objetivos')).toBeOnTheScreen();

    // The current level ("Deudas caras") is surfaced (hero + row + ring center).
    expect(screen.getAllByText('Deudas caras').length).toBeGreaterThan(0);
  });

  it('shows the cold-start prompt when there is no snapshot yet', () => {
    mockUseHierarchy.mockReturnValue(
      hierarchyResult({ snapshot: null, evaluation: null, profile: EMPTY_PROFILE }),
    );

    renderWithProviders(<HierarchyScreen />);

    expect(screen.getByText('Empieza aquí')).toBeOnTheScreen();
    expect(screen.getByText('Añadir')).toBeOnTheScreen();
  });

  it('tapping the cold-start CTA opens the financial-data form', () => {
    mockUseHierarchy.mockReturnValue(
      hierarchyResult({ snapshot: null, evaluation: null, profile: EMPTY_PROFILE }),
    );

    renderWithProviders(<HierarchyScreen />);

    fireEvent.press(screen.getByText('Añadir'));

    expect(screen.getByText('Tus datos')).toBeOnTheScreen();
  });

  it('in locked preview keeps the ring/levels and soft-locks debts, goals and edit', () => {
    mockUseHierarchy.mockReturnValue(hierarchyResult());

    renderWithProviders(<HierarchyScreen locked />);

    expect(screen.getAllByText('Deudas caras').length).toBeGreaterThan(0);
    expect(screen.getByText('El camino completo')).toBeOnTheScreen();
    expect(screen.getByText('Deudas')).toBeOnTheScreen();
    expect(screen.getByText('Metas personales')).toBeOnTheScreen();
    expect(screen.getByText('Tus datos')).toBeOnTheScreen();
    expect(screen.queryByText('Editar')).toBeNull();
  });
});
