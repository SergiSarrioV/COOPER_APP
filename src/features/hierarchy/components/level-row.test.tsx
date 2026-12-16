import type { LevelStatus } from '@/core/hierarchy';
import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { LevelRow } from './level-row';

const CURRENT: LevelStatus = {
  id: 'starterCushion',
  index: 1,
  state: 'current',
  progress: 0.5,
  targetCents: 100_000,
  remainingCents: 50_000,
};

const LOCKED: LevelStatus = {
  id: 'emergencyFund',
  index: 3,
  state: 'locked',
  progress: null,
  targetCents: null,
  remainingCents: null,
};

describe('LevelRow', () => {
  it('shows the numeral, name and current-state chip collapsed', () => {
    renderWithProviders(<LevelRow level={CURRENT} />);

    expect(screen.getByText('1')).toBeOnTheScreen();
    expect(screen.getByText('Colchón inicial')).toBeOnTheScreen();
    expect(screen.getByText('Estás aquí')).toBeOnTheScreen();

    // The methodology copy stays hidden until the row is tapped.
    const row = screen.getByRole('button');
    expect(row.props.accessibilityState).toEqual({ expanded: false });
    expect(screen.queryByText(/Te faltan/)).toBeNull();
  });

  it('reveals the description and remaining amount when expanded', () => {
    renderWithProviders(<LevelRow level={CURRENT} />);

    fireEvent.press(screen.getByRole('button'));

    expect(screen.getByRole('button').props.accessibilityState).toEqual({ expanded: true });
    // 50.000 cents still missing → "Te faltan 500,00 €".
    expect(screen.getByText(/Te faltan.*500,00/)).toBeOnTheScreen();
  });

  it('marks a locked level with the "more later" state', () => {
    renderWithProviders(<LevelRow level={LOCKED} />);

    expect(screen.getByText('Fondo de emergencia')).toBeOnTheScreen();
    expect(screen.getByText('Más adelante')).toBeOnTheScreen();
    expect(screen.getByLabelText('Fondo de emergencia. Más adelante')).toBeOnTheScreen();
  });
});
