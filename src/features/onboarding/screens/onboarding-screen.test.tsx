/**
 * Smoke test for the first-run Onboarding screen.
 *
 * No data hook — it takes `onDone`/`onSetupLadder` callbacks and drives a
 * paginated ScrollView. It reads `ReduceMotion.System` at module load, which
 * the global reanimated mock omits, so we re-mock reanimated locally with that
 * constant added. All four pages mount inside the horizontal pager.
 */

import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { OnboardingScreen } from './onboarding-screen';

// The global reanimated mock lacks `ReduceMotion` (read as `ReduceMotion.System`
// in this screen's module scope). Mirror the global surface plus that constant.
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

describe('OnboardingScreen', () => {
  it('renders the first page, the skip control and the "next" CTA', () => {
    renderWithProviders(<OnboardingScreen onDone={jest.fn()} onSetupLadder={jest.fn()} />);

    expect(screen.getByText('Apunta cada movimiento')).toBeOnTheScreen();
    expect(screen.getByText('Saltar')).toBeOnTheScreen();
    expect(screen.getByText('Siguiente')).toBeOnTheScreen();
  });

  it('mounts all four intro pages in the pager', () => {
    renderWithProviders(<OnboardingScreen onDone={jest.fn()} onSetupLadder={jest.fn()} />);

    expect(screen.getByText('Apunta cada movimiento')).toBeOnTheScreen();
    expect(screen.getByText('Compara con tu presupuesto')).toBeOnTheScreen();
    expect(screen.getByText('Sube por tu escalera de ahorro')).toBeOnTheScreen();
    expect(screen.getByText('Todo tuyo, siempre')).toBeOnTheScreen();
  });

  it('finishes the intro when the user taps "Saltar"', () => {
    const onDone = jest.fn();
    renderWithProviders(<OnboardingScreen onDone={onDone} onSetupLadder={jest.fn()} />);

    fireEvent.press(screen.getByText('Saltar'));
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
