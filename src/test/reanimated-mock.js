/**
 * The single source of truth for the reanimated mock. `jest.setup.ts` installs
 * it globally (`jest.mock('react-native-reanimated', () => require('@/test/reanimated-mock'))`),
 * so every component test gets it automatically. Some test files also opt in
 * explicitly with the same line — harmless, and it documents the dependency.
 *
 * It renders Animated.* as their RN equivalents (entering/exiting/layout props
 * are inert), returns stable values from the hooks, and models the
 * `FadeInDown.duration(x).delay(y)` builder chain as chainable no-ops — without
 * pulling react-native-worklets native code (which is undefined under Node).
 */

const RN = require('react-native');

// A callable object whose every method returns itself — models the
// `FadeInDown.duration(x).delay(y)` builder chain without doing anything.
const chainable = () =>
  new Proxy(() => chainable(), {
    get: (_t, key) => (typeof key === 'symbol' ? undefined : () => chainable()),
  });

const Animated = {
  View: RN.View,
  ScrollView: RN.ScrollView,
  FlatList: RN.FlatList,
  Text: RN.Text,
  Image: RN.Image,
  createAnimatedComponent: (component) => component,
};

const Easing = new Proxy(
  {},
  { get: () => (...args) => (typeof args[0] === 'function' ? args[0] : (x) => x) },
);

module.exports = {
  __esModule: true,
  default: Animated,
  // Entering / exiting / layout presets (all chainable builders).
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
  // Hooks.
  useSharedValue: (value) => ({ value }),
  useDerivedValue: () => ({ value: undefined }),
  useAnimatedStyle: () => ({}),
  useAnimatedScrollHandler: () => () => {},
  useAnimatedRef: () => ({ current: null }),
  useAnimatedProps: () => ({}),
  // Mirror deps-driven reactions so counting money text lands on the target
  // under Jest (the real worklet fires every frame; we only need the settle).
  useAnimatedReaction: (prepare, react, deps) => {
    const React = require('react');
    React.useEffect(() => {
      try {
        const value = prepare();
        react(value, null);
      } catch {
        // Shared values may be unset during the first paint in some trees.
      }
    }, deps);
  },
  useScrollViewOffset: () => ({ value: 0 }),
  useReducedMotion: () => false,
  useFrameCallback: () => ({ setActive: () => {} }),
  // Animation drivers — return the target value so reads stay sane.
  withSpring: (value) => value,
  withTiming: (value) => value,
  withDelay: (_delay, value) => value,
  withSequence: (...values) => values[values.length - 1],
  withRepeat: (value) => value,
  interpolate: () => 0,
  interpolateColor: () => 'rgba(0,0,0,0)',
  scrollTo: () => {},
  measure: () => ({ x: 0, y: 0, width: 0, height: 0, pageX: 0, pageY: 0 }),
  runOnJS: (fn) => fn,
  runOnUI: (fn) => fn,
  cancelAnimation: () => {},
  Extrapolation: { CLAMP: 'clamp', EXTEND: 'extend', IDENTITY: 'identity' },
  // The piece the global setup mock omits — the reason this file exists.
  ReduceMotion: { System: 'system', Always: 'always', Never: 'never' },
  Easing,
};
