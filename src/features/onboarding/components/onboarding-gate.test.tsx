import { router } from 'expo-router';

import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { OnboardingGate } from './onboarding-gate';

// The intro screen is a heavy animated pager; the GATE only decides whether to
// show it and wires its two CTAs. Double the screen with tappable stand-ins.
jest.mock('../screens/onboarding-screen', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');
  return {
    __esModule: true,
    OnboardingScreen: ({
      onDone,
      onSetupLadder,
    }: {
      onDone: () => void;
      onSetupLadder: () => void;
    }) =>
      React.createElement(
        React.Fragment,
        null,
        React.createElement(Text, null, 'ONBOARDING_INTRO'),
        React.createElement(
          Pressable,
          { accessibilityRole: 'button', accessibilityLabel: 'done', onPress: onDone },
          React.createElement(Text, null, 'done'),
        ),
        React.createElement(
          Pressable,
          { accessibilityRole: 'button', accessibilityLabel: 'ladder', onPress: onSetupLadder },
          React.createElement(Text, null, 'ladder'),
        ),
      ),
  };
});

beforeEach(() => {
  (router.push as jest.Mock).mockClear();
});

describe('OnboardingGate', () => {
  it('stays out of the way once onboarding is done', () => {
    // Default test settings have onboardingDone: true.
    renderWithProviders(<OnboardingGate />);

    expect(screen.queryByText('ONBOARDING_INTRO')).toBeNull();
  });

  it('shows the intro when onboarding is not done', () => {
    renderWithProviders(<OnboardingGate />, { settings: { onboardingDone: false } });

    expect(screen.getByText('ONBOARDING_INTRO')).toBeOnTheScreen();
  });

  it('navigates to the Escalera when the user chooses to set it up first', () => {
    renderWithProviders(<OnboardingGate />, { settings: { onboardingDone: false } });

    fireEvent.press(screen.getByLabelText('ladder'));

    expect(router.push).toHaveBeenCalledWith('/hierarchy');
  });
});
