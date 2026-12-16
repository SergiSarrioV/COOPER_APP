/**
 * Global setup for the component/UI test suite (jest-expo).
 *
 * Philosophy — "el modelo de la aplicación" stays real, only device I/O is
 * stubbed: components render through the true theme/currency/i18n/money code
 * paths, but the settings *persistence* (native key-value store) — which is not
 * a component's concern — is replaced with a controllable in-memory value.
 */

// @testing-library/react-native v13 auto-registers its Jest matchers
// (toBeOnTheScreen, toHaveTextContent, …) — no extend-expect import needed.

import { DEFAULT_DASHBOARD_LAYOUT } from '@/core/finance';
import { type AppSettings } from '@/data/settings-repository';

// Deterministic settings every component test starts from. test-utils'
// `renderWithProviders({ settings })` merges overrides onto this; `beforeEach`
// resets it so tests never bleed into each other. Light theme + 'es' language
// make snapshots of color/text deterministic regardless of the host locale.
const DEFAULT_TEST_SETTINGS: AppSettings = {
  currency: 'EUR',
  themeMode: 'light',
  language: 'es',
  biometricLock: false,
  onboardingDone: true,
  closeReminder: false,
  secondaryCurrency: null,
  savingsCardPin: 'monthly',
  dashboardLayout: DEFAULT_DASHBOARD_LAYOUT,
};

declare global {
  // eslint-disable-next-line no-var
  var __COOPER_TEST_SETTINGS__: typeof DEFAULT_TEST_SETTINGS;
}

globalThis.__COOPER_TEST_SETTINGS__ = { ...DEFAULT_TEST_SETTINGS };

beforeEach(() => {
  globalThis.__COOPER_TEST_SETTINGS__ = { ...DEFAULT_TEST_SETTINGS };
});

// The settings context: real shape, stubbed persistence. Reading the global at
// call time lets a test set currency/theme/language before it renders.
jest.mock('@/hooks/use-settings', () => ({
  __esModule: true,
  useSettings: () => ({
    settings: globalThis.__COOPER_TEST_SETTINGS__,
    ready: true,
    setCurrency: jest.fn(async () => {}),
    setThemeMode: jest.fn(async () => {}),
    setLanguage: jest.fn(async () => {}),
    setBiometricLock: jest.fn(async () => {}),
    setOnboardingDone: jest.fn(async () => {}),
    setCloseReminder: jest.fn(async () => {}),
    setSecondaryCurrency: jest.fn(async () => {}),
    setSavingsCardPin: jest.fn(async () => {}),
    setDashboardLayout: jest.fn(async () => {}),
    reload: jest.fn(async () => {}),
  }),
  SettingsProvider: ({ children }: { children: React.ReactNode }) => children,
}));

// --- Native-module stubs ----------------------------------------------------
// These render nothing native but keep the tree mountable. Each renders a plain
// View/passthrough so layout and accessibility still work in the test renderer.

// Reanimated: install the single shared mock (src/test/reanimated-mock.js) so
// the global setup and the per-file opt-ins never diverge. The library's own
// `/mock` pulls react-native-worklets native code (undefined under Node), so
// the shared file hand-rolls the exact surface the app uses.
jest.mock('react-native-reanimated', () => require('@/test/reanimated-mock'));

// Gesture Handler — Modal sheets wrap content in GestureHandlerRootView; under
// Jest the native install() is missing, so pass children through as a View.
jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    __esModule: true,
    GestureHandlerRootView: (props: any) => React.createElement(View, props),
    GestureDetector: ({ children }: any) => children,
    Gesture: {},
    Swipeable: View,
    DrawerLayout: View,
    State: {},
    PanGestureHandler: View,
    BaseButton: View,
    RectButton: View,
    BorderlessButton: View,
    TouchableOpacity: View,
    Directions: {},
  };
});

// Draggable list — render rows via renderItem so a11y labels stay queryable.
jest.mock('react-native-draggable-flatlist', () => {
  const React = require('react');
  const { View } = require('react-native');
  function MockList({ data, renderItem, keyExtractor }: any) {
    return React.createElement(
      View,
      { testID: 'draggable-list' },
      (data ?? []).map((item: any, index: number) =>
        renderItem({
          item,
          drag: jest.fn(),
          isActive: false,
          getIndex: () => index,
        }),
      ),
    );
  }
  return {
    __esModule: true,
    default: MockList,
    ScaleDecorator: ({ children }: any) => children,
    OpacityDecorator: ({ children }: any) => children,
    ShadowDecorator: ({ children }: any) => children,
  };
});

// SF Symbols — decorative glyphs; render as a passthrough View.
jest.mock('expo-symbols', () => {
  const React = require('react');
  const { View } = require('react-native');
  return { __esModule: true, SymbolView: (props: any) => React.createElement(View, props) };
});

// expo-image — render as a View so `source`/`accessibilityLabel` still apply.
jest.mock('expo-image', () => {
  const React = require('react');
  const { View } = require('react-native');
  return { __esModule: true, Image: (props: any) => React.createElement(View, props) };
});

// Native date picker — a stub View; tests drive dates through props/handlers.
jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  const { View } = require('react-native');
  return { __esModule: true, default: (props: any) => React.createElement(View, props) };
});

// expo-router — navigation is stubbed with spies; Link becomes a Pressable so
// "the user taps a link" is still observable.
jest.mock('expo-router', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');
  const router = {
    push: jest.fn(),
    replace: jest.fn(),
    navigate: jest.fn(),
    back: jest.fn(),
    canGoBack: jest.fn(() => false),
    setParams: jest.fn(),
    dismiss: jest.fn(),
    dismissAll: jest.fn(),
  };
  const Link = ({ children, onPress, href, ...rest }: any) =>
    React.createElement(
      Pressable,
      { onPress, accessibilityRole: 'link', ...rest },
      typeof children === 'string' ? React.createElement(Text, null, children) : children,
    );
  const passthrough = ({ children }: any) => children ?? null;
  const withScreen = () => Object.assign((p: any) => p.children ?? null, { Screen: () => null });
  return {
    __esModule: true,
    router,
    useRouter: () => router,
    useNavigation: () => ({ setOptions: jest.fn(), navigate: jest.fn(), goBack: jest.fn() }),
    useLocalSearchParams: () => ({}),
    useGlobalSearchParams: () => ({}),
    usePathname: () => '/',
    useFocusEffect: () => {},
    Redirect: () => null,
    Link,
    Slot: passthrough,
    Stack: withScreen(),
    Tabs: withScreen(),
  };
});

// Native bottom tabs (SwiftUI-backed) — render triggers/labels/icons as plain
// views so the localized tab labels stay queryable.
jest.mock('expo-router/unstable-native-tabs', () => {
  const React = require('react');
  const { View, Text } = require('react-native');
  const Passthrough = ({ children }: any) => React.createElement(View, null, children);
  const Label = ({ children }: any) =>
    typeof children === 'string' ? React.createElement(Text, null, children) : children ?? null;
  const Icon = () => null;
  const Trigger = Object.assign(({ children }: any) => React.createElement(View, null, children), {
    Label,
    Icon,
  });
  const NativeTabs = Object.assign(Passthrough, { Trigger });
  return { __esModule: true, NativeTabs };
});

// Biometric auth — default success; per-test files override to drive failure.
jest.mock('expo-local-authentication', () => ({
  __esModule: true,
  hasHardwareAsync: jest.fn(async () => true),
  isEnrolledAsync: jest.fn(async () => true),
  supportedAuthenticationTypesAsync: jest.fn(async () => [1, 2]),
  authenticateAsync: jest.fn(async () => ({ success: true })),
  AuthenticationType: { FINGERPRINT: 1, FACIAL_RECOGNITION: 2, IRIS: 3 },
}));

// In-app browser (external links).
jest.mock('expo-web-browser', () => ({
  __esModule: true,
  openBrowserAsync: jest.fn(async () => ({ type: 'opened' })),
  dismissBrowser: jest.fn(),
  WebBrowserPresentationStyle: {
    AUTOMATIC: 'automatic',
    PAGE_SHEET: 'pageSheet',
    FORM_SHEET: 'formSheet',
    FULL_SCREEN: 'fullScreen',
    OVER_FULL_SCREEN: 'overFullScreen',
  },
}));

// Native splash controller.
jest.mock('expo-splash-screen', () => ({
  __esModule: true,
  hideAsync: jest.fn(async () => {}),
  preventAutoHideAsync: jest.fn(async () => {}),
  setOptions: jest.fn(),
}));

// Worklets bridge — run scheduled callbacks synchronously on the JS thread.
jest.mock('react-native-worklets', () => ({
  __esModule: true,
  scheduleOnRN: (fn: (...args: unknown[]) => unknown, ...args: unknown[]) => fn(...args),
  scheduleOnUI: (fn: (...args: unknown[]) => unknown, ...args: unknown[]) => fn(...args),
  runOnJS: (fn: (...args: unknown[]) => unknown) => fn,
  runOnUI: (fn: (...args: unknown[]) => unknown) => fn,
}));
