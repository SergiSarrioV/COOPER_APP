import { renderWithProviders, screen } from '@/test/test-utils';

import { LevelProgressBar } from './level-progress-bar';

// The global reanimated mock omits `ReduceMotion`, which this bar reads as
// `ReduceMotion.System` on mount; opt into the superset mock that adds it.
jest.mock('react-native-reanimated', () => require('@/test/reanimated-mock'));

describe('LevelProgressBar', () => {
  it('describes its progress to assistive tech as a percentage progressbar', () => {
    renderWithProviders(<LevelProgressBar progress={0.5} levelName="Colchón inicial" />);

    // The Spanish a11y label spells out the level and the whole percent, and
    // the node reads as a progressbar valued at 50/100.
    const bar = screen.getByLabelText('Colchón inicial: 50 por ciento completado');
    expect(bar.props.accessibilityRole).toBe('progressbar');
    expect(bar.props.accessibilityValue).toEqual({ min: 0, max: 100, now: 50 });
  });

  it('clamps a ratio above 1 to 100%', () => {
    renderWithProviders(<LevelProgressBar progress={1.4} levelName="Futuro" />);
    const bar = screen.getByLabelText('Futuro: 100 por ciento completado');
    expect(bar.props.accessibilityValue.now).toBe(100);
  });

  it('clamps a negative ratio to 0%', () => {
    renderWithProviders(<LevelProgressBar progress={-0.3} levelName="Objetivos" />);
    expect(screen.getByLabelText('Objetivos: 0 por ciento completado')).toBeOnTheScreen();
  });
});
