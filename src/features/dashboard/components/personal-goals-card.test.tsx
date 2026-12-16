import { goalsSummary, type Goal } from '@/core/goals';
import { renderWithProviders, screen } from '@/test/test-utils';

import { PersonalGoalsCard } from './personal-goals-card';

// The aggregate bar springs with `ReduceMotion`, absent from the global mock.
jest.mock('react-native-reanimated', () => require('@/test/reanimated-mock'));

function goal(over: Partial<Goal>): Goal {
  return {
    id: 'g',
    name: 'Meta',
    targetCents: 100000,
    assignedCents: 0,
    dueMonthKey: null,
    achieved: false,
    updatedAt: '2026-07-01T00:00:00.000Z',
    ...over,
  };
}

describe('PersonalGoalsCard', () => {
  it('shows the combined funding, the top goals and how many more there are', () => {
    const summary = goalsSummary([
      goal({ id: 'g1', name: 'Viaje', targetCents: 100000, assignedCents: 50000 }),
      goal({ id: 'g2', name: 'Coche', targetCents: 200000, assignedCents: 200000 }),
      goal({ id: 'g3', name: 'Boda', targetCents: 100000, assignedCents: 10000 }),
      goal({ id: 'g4', name: 'Casa', targetCents: 500000, assignedCents: 0 }),
    ]);
    renderWithProviders(<PersonalGoalsCard summary={summary} />);

    expect(screen.getByText('Objetivos personales')).toBeOnTheScreen();
    // covered 2.600 / target 9.000 → 29 %.
    expect(screen.getByText('29 %')).toBeOnTheScreen();
    expect(screen.getByText(/Asignado.*2\.?600,00.*de.*9\.?000,00/)).toBeOnTheScreen();
    // Three most-funded goals listed; the fourth folds into "+1 meta más".
    expect(screen.getByText('Coche')).toBeOnTheScreen();
    expect(screen.getByText('Viaje')).toBeOnTheScreen();
    expect(screen.getByText('Boda')).toBeOnTheScreen();
    expect(screen.queryByText('Casa')).toBeNull();
    expect(screen.getByText('+1 meta más')).toBeOnTheScreen();
  });

  it('points at the Escalera when there are no goals yet', () => {
    renderWithProviders(<PersonalGoalsCard summary={goalsSummary([])} />);

    expect(screen.getByText('Objetivos personales')).toBeOnTheScreen();
    expect(
      screen.getByText('Crea metas personales en la Escalera y aquí verás su progreso.'),
    ).toBeOnTheScreen();
  });
});
