import { ScrollView } from 'react-native';

import { goalsSummary } from '@/core/goals';
import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { SavingsGoalPager } from './savings-goal-pager';

// The paged cards spring with `ReduceMotion`, absent from the global mock.
jest.mock('react-native-reanimated', () => require('@/test/reanimated-mock'));

const BASE = {
  monthlyGoalCents: 40000,
  monthlySavedCents: 20000,
  goals: goalsSummary([]),
};

/** Give the pager a width so it mounts the horizontal card ScrollView. */
function layout(width = 300) {
  fireEvent(screen.getByTestId('pager'), 'layout', {
    nativeEvent: { layout: { width, height: 140, x: 0, y: 0 } },
  });
  return width;
}

describe('SavingsGoalPager', () => {
  it('shows page dots and marks the pinned card as principal', () => {
    renderWithProviders(
      <SavingsGoalPager pinned="monthly" onPin={jest.fn()} testID="pager" {...BASE} />,
    );

    expect(screen.getByLabelText('Tarjeta 1 de 2. Desliza para cambiar.')).toBeOnTheScreen();
    // Page 0 shows the pinned card, so the pin action reads as already-principal.
    expect(screen.getByText('Principal')).toBeOnTheScreen();
    expect(screen.getByLabelText('Esta tarjeta es la principal')).toBeOnTheScreen();
  });

  it('renders the monthly savings card once it has a width', () => {
    renderWithProviders(
      <SavingsGoalPager pinned="monthly" onPin={jest.fn()} testID="pager" {...BASE} />,
    );

    layout();
    expect(screen.getByText('Objetivo mensual de ahorro')).toBeOnTheScreen();
  });

  it('pins the card the user swiped to as the new principal', async () => {
    const onPin = jest.fn(async () => {});
    renderWithProviders(
      <SavingsGoalPager pinned="monthly" onPin={onPin} testID="pager" {...BASE} />,
    );

    const width = layout();
    // Swipe to the second page (the personal-goals card).
    fireEvent(screen.UNSAFE_getByType(ScrollView), 'momentumScrollEnd', {
      nativeEvent: {
        contentOffset: { x: width, y: 0 },
        contentSize: { width: width * 2, height: 140 },
        layoutMeasurement: { width, height: 140 },
      },
    });

    // The pin action now offers to make the visible card principal.
    fireEvent.press(screen.getByLabelText('Fijar esta tarjeta como principal'));
    expect(onPin).toHaveBeenCalledWith('goals');
  });
});
