import { renderWithProviders, screen } from '@/test/test-utils';

import { AppTabs } from './app-tabs';

// The native tabs primitive (expo-router/unstable-native-tabs) is not in the
// global harness — it drives a real native navigator. Render it as plain views
// so the localized tab labels the user reads stay observable.
jest.mock('expo-router/unstable-native-tabs', () => {
  const React = require('react');
  const { Text, View } = require('react-native');
  const Label = ({ children }: { children: React.ReactNode }) =>
    React.createElement(Text, null, children);
  const Icon = () => null;
  const Trigger = Object.assign(
    ({ children }: { children: React.ReactNode }) => React.createElement(View, null, children),
    { Label, Icon, VectorIcon: () => null },
  );
  const NativeTabs = Object.assign(
    ({ children }: { children: React.ReactNode }) => React.createElement(View, null, children),
    { Trigger, BottomAccessory: () => null },
  );
  return { __esModule: true, NativeTabs };
});

describe('AppTabs', () => {
  it('shows the four localized tab labels (Spanish)', () => {
    renderWithProviders(<AppTabs />);
    expect(screen.getByText('Panel')).toBeOnTheScreen();
    expect(screen.getByText('Registro')).toBeOnTheScreen();
    expect(screen.getByText('Escalera')).toBeOnTheScreen();
    expect(screen.getByText('Ajustes')).toBeOnTheScreen();
  });

  it('localizes the tab labels in English', () => {
    renderWithProviders(<AppTabs />, { language: 'en' });
    expect(screen.getByText('Dashboard')).toBeOnTheScreen();
    expect(screen.getByText('Log')).toBeOnTheScreen();
    expect(screen.getByText('Ladder')).toBeOnTheScreen();
    expect(screen.getByText('Settings')).toBeOnTheScreen();
  });
});
