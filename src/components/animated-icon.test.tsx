import * as SplashScreen from 'expo-splash-screen';

import { act, fireEvent, renderWithProviders, screen, waitFor } from '@/test/test-utils';

import { AnimatedSplashOverlay } from './animated-icon';

// Not in the global harness: the native splash controller and the worklets
// bridge. Stub them so the JS handoff logic runs in Node.
jest.mock('expo-splash-screen', () => ({
  __esModule: true,
  hideAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('react-native-worklets', () => ({
  __esModule: true,
  scheduleOnRN: (fn: (...args: unknown[]) => unknown, ...args: unknown[]) => fn(...args),
}));

const LAYOUT_EVENT = { nativeEvent: { layout: { x: 0, y: 0, width: 120, height: 120 } } };

describe('AnimatedSplashOverlay', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('covers the screen with the brand splash before the app is shown', () => {
    renderWithProviders(<AnimatedSplashOverlay />);
    // The cover is mounted — it carries the onLayout handoff hook — so the user
    // never sees a flash of app between the native splash and the overlay.
    const covers = screen.root.findAll((node) => typeof node.props.onLayout === 'function');
    expect(covers.length).toBeGreaterThan(0);
  });

  it('hands off from the native splash once the cover has laid out', async () => {
    renderWithProviders(<AnimatedSplashOverlay />);

    await act(async () => {
      screen.root
        .findAll((node) => typeof node.props.onLayout === 'function')
        .forEach((node) => fireEvent(node, 'layout', LAYOUT_EVENT));
    });

    await waitFor(() => expect(SplashScreen.hideAsync).toHaveBeenCalled());
  });
});
