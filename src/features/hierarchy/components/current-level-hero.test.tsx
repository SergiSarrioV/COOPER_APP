import type { LevelStatus } from '@/core/hierarchy';
import { renderWithProviders, screen } from '@/test/test-utils';

import { CurrentLevelHero } from './current-level-hero';

// The hero renders LevelProgressBar, which reads `ReduceMotion.System` — a
// field the global reanimated mock omits. Opt into the superset mock.
jest.mock('react-native-reanimated', () => require('@/test/reanimated-mock'));

const CUSHION: LevelStatus = {
  id: 'starterCushion',
  index: 1,
  state: 'current',
  progress: 0.5,
  targetCents: 100_000,
  remainingCents: 50_000,
};

const DEBTS: LevelStatus = {
  id: 'expensiveDebts',
  index: 2,
  state: 'current',
  progress: null,
  targetCents: null,
  remainingCents: 40_000,
};

describe('CurrentLevelHero', () => {
  it('shows the current level, its name and the amount still to save', () => {
    renderWithProviders(<CurrentLevelHero level={CUSHION} />);

    expect(screen.getByText('Nivel 1 de 5')).toBeOnTheScreen();
    expect(screen.getByText('Estás aquí')).toBeOnTheScreen();
    expect(screen.getByText('Colchón inicial')).toBeOnTheScreen();
    expect(screen.getByText('Te falta por ahorrar')).toBeOnTheScreen();
    // 50.000 cents → 500,00 € (no thousands separator under Node ICU).
    expect(screen.getByText(/500,00/)).toBeOnTheScreen();
  });

  it('exposes a combined accessibility label (level + name + remaining)', () => {
    renderWithProviders(<CurrentLevelHero level={CUSHION} />);
    expect(
      screen.getByLabelText(/Nivel 1 de 5: Colchón inicial\. Te falta por ahorrar: .*500,00/),
    ).toBeOnTheScreen();
  });

  it('uses the debt caption when the current level is expensive debts', () => {
    renderWithProviders(<CurrentLevelHero level={DEBTS} />);
    expect(screen.getByText('Deudas caras')).toBeOnTheScreen();
    expect(screen.getByText('Deuda pendiente')).toBeOnTheScreen();
    expect(screen.getByText(/400,00/)).toBeOnTheScreen();
  });
});
