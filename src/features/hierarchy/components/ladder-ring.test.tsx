import type { HierarchyEvaluation, LevelStatus } from '@/core/hierarchy';
import { renderWithProviders, screen } from '@/test/test-utils';

import { LadderRing } from './ladder-ring';

function level(
  id: LevelStatus['id'],
  index: number,
  state: LevelStatus['state'],
  progress: number | null,
): LevelStatus {
  return { id, index, state, progress, targetCents: null, remainingCents: null };
}

// Current level 1 measured at 50%.
const MEASURED: HierarchyEvaluation = {
  currentLevelId: 'starterCushion',
  levels: [
    level('starterCushion', 1, 'current', 0.5),
    level('expensiveDebts', 2, 'locked', null),
    level('emergencyFund', 3, 'locked', null),
    level('future', 4, 'locked', null),
    level('goals', 5, 'locked', null),
  ],
};

// Current level 5 (goals) has no honest ratio — an indeterminate "you are here".
const INDETERMINATE: HierarchyEvaluation = {
  currentLevelId: 'goals',
  levels: [
    level('starterCushion', 1, 'completed', 1),
    level('expensiveDebts', 2, 'completed', 1),
    level('emergencyFund', 3, 'completed', 1),
    level('future', 4, 'completed', 1),
    level('goals', 5, 'current', null),
  ],
};

describe('LadderRing', () => {
  it('shows the measured percent in the center and narrates it as a progressbar', () => {
    renderWithProviders(
      <LadderRing evaluation={MEASURED} currentIndex={1} currentName="Colchón inicial" />,
    );

    expect(screen.getByText('50 %')).toBeOnTheScreen();
    expect(screen.getByText('Colchón inicial')).toBeOnTheScreen();

    const ring = screen.getByRole('progressbar');
    expect(ring.props.accessibilityValue).toEqual({ min: 0, max: 100, now: 50 });
    expect(
      screen.getByLabelText(
        'Escalera de 5 pasos: estás en el paso 1, Colchón inicial, completado al 50 %',
      ),
    ).toBeOnTheScreen();
  });

  it('falls back to the step position (no fake percent) when the level is indeterminate', () => {
    renderWithProviders(
      <LadderRing evaluation={INDETERMINATE} currentIndex={5} currentName="Objetivos" />,
    );

    // Center shows "5/5", not a percent, and there is no progressbar role.
    expect(screen.getByText('5/5')).toBeOnTheScreen();
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(
      screen.getByLabelText('Escalera de 5 pasos: estás en el paso 5, Objetivos'),
    ).toBeOnTheScreen();
  });
});
