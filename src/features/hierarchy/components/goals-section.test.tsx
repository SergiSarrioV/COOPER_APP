import type { Goal } from '@/core/goals';
import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { GoalsSection } from './goals-section';

// GoalsSection renders GoalRow → LevelProgressBar, which reads
// `ReduceMotion.System` — a field the global reanimated mock omits.
jest.mock('react-native-reanimated', () => require('@/test/reanimated-mock'));

function goal(overrides: Partial<Goal> = {}): Goal {
  return {
    id: 'g1',
    name: 'Viaje',
    targetCents: 30_000,
    assignedCents: 5_000,
    dueMonthKey: null,
    achieved: false,
    updatedAt: '2026-07-01T00:00:00.000Z',
    ...overrides,
  };
}

const noop = async () => {};

describe('GoalsSection', () => {
  it('invites the first goal when the list is empty and opens the form on the CTA', () => {
    renderWithProviders(
      <GoalsSection
        goals={[]}
        savingsPoolCents={0}
        emergencyIncomplete={false}
        onSaveGoal={noop}
        onRemoveGoal={noop}
      />,
    );

    expect(screen.getByText('Ahorra para lo que te ilusiona')).toBeOnTheScreen();

    fireEvent.press(screen.getByText('Crear mi primera meta'));
    expect(screen.getByText('Nueva meta')).toBeOnTheScreen();
  });

  it('headlines the unassigned savings and lists the active goal', () => {
    renderWithProviders(
      <GoalsSection
        goals={[goal()]}
        savingsPoolCents={10_000}
        emergencyIncomplete={false}
        onSaveGoal={noop}
        onRemoveGoal={noop}
      />,
    );

    // Pool 100,00 € − assigned 50,00 € → 50,00 € unassigned.
    expect(screen.getByText(/Sin asignar:.*50,00/)).toBeOnTheScreen();
    expect(screen.getByText('Viaje')).toBeOnTheScreen();
  });

  it('warns (in danger) when assignments exceed the savings pot', () => {
    renderWithProviders(
      <GoalsSection
        goals={[goal({ assignedCents: 20_000 })]}
        savingsPoolCents={10_000}
        emergencyIncomplete={false}
        onSaveGoal={noop}
        onRemoveGoal={noop}
      />,
    );

    // Assigned 200,00 € over a 100,00 € pool → 100,00 € over-assigned.
    expect(screen.getByText(/Has asignado.*100,00.*de más/)).toBeOnTheScreen();
  });
});
