import type { Goal } from '@/core/goals';
import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { GoalRow } from './goal-row';

// The row renders LevelProgressBar, which reads `ReduceMotion.System` — a
// field the global reanimated mock omits. Opt into the superset mock.
jest.mock('react-native-reanimated', () => require('@/test/reanimated-mock'));

function goal(overrides: Partial<Goal> = {}): Goal {
  return {
    id: 'g1',
    name: 'Viaje',
    targetCents: 10_000,
    assignedCents: 5_000,
    dueMonthKey: null,
    achieved: false,
    updatedAt: '2026-07-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('GoalRow', () => {
  it('shows the name and the "assigned of target" line, and edits on tap', () => {
    const onEdit = jest.fn();
    const g = goal();
    renderWithProviders(<GoalRow goal={g} onEdit={onEdit} onAchieve={() => {}} />);

    expect(screen.getByText('Viaje')).toBeOnTheScreen();
    // 50,00 € assigned of 100,00 €.
    expect(screen.getByText(/50,00.*de.*100,00/)).toBeOnTheScreen();
    expect(screen.queryByText('✓ Conseguido')).toBeNull();

    fireEvent.press(screen.getByText('Viaje'));
    expect(onEdit).toHaveBeenCalledWith(g);
  });

  it('shows the reached chip and archives via the explicit action when fully funded', () => {
    const onAchieve = jest.fn();
    const onEdit = jest.fn();
    const g = goal({ assignedCents: 10_000 });
    renderWithProviders(<GoalRow goal={g} onEdit={onEdit} onAchieve={onAchieve} />);

    expect(screen.getByText('✓ Conseguido')).toBeOnTheScreen();

    fireEvent.press(screen.getByText('Marcar como cumplida'));
    expect(onAchieve).toHaveBeenCalledWith(g);
    // Archiving must not double as opening the editor.
    expect(onEdit).not.toHaveBeenCalled();
  });
});
