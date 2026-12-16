import type { Waterfall } from '@/core/finance';
import { renderWithProviders, screen } from '@/test/test-utils';

import { WaterfallChart } from './waterfall-chart';

// Floating bars spring with `ReduceMotion`, absent from the global mock.
jest.mock('react-native-reanimated', () => require('@/test/reanimated-mock'));

const WATERFALL: Waterfall = {
  steps: [
    { id: 'income', kind: 'increase', deltaCents: 300000, levelStartCents: 0, levelEndCents: 300000 },
    { id: 'alimentacion', kind: 'decrease', deltaCents: -100000, levelStartCents: 300000, levelEndCents: 200000 },
    { id: 'others', kind: 'decrease', deltaCents: -50000, levelStartCents: 200000, levelEndCents: 150000 },
    { id: 'remaining', kind: 'total', deltaCents: 150000, levelStartCents: 0, levelEndCents: 150000 },
  ],
  minCents: 0,
  maxCents: 300000,
};

describe('WaterfallChart', () => {
  it('resolves a readable label for each step, including income, grouped tail and total', () => {
    renderWithProviders(<WaterfallChart waterfall={WATERFALL} />);

    expect(screen.getByText('Ingresos')).toBeOnTheScreen();
    expect(screen.getByText('Alimentación')).toBeOnTheScreen();
    expect(screen.getByText('Resto')).toBeOnTheScreen(); // the 'others' tail
    expect(screen.getByText('Dinero restante')).toBeOnTheScreen(); // the total bar
  });

  it('gives each step an accessibility label pairing its name with its amount', () => {
    renderWithProviders(<WaterfallChart waterfall={WATERFALL} />);
    expect(screen.getByLabelText(/Ingresos: 3\.?000,00/)).toBeOnTheScreen();
    expect(screen.getByLabelText(/Dinero restante: 1\.?500,00/)).toBeOnTheScreen();
  });
});
