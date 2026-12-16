import type { ExpenseShare } from '@/core/finance';
import { renderWithProviders, screen } from '@/test/test-utils';

import { ExpenseShareChart } from './expense-share-chart';

const SHARES: ExpenseShare[] = [
  { id: 'alimentacion', amountCents: 60000, percent: 60 },
  { id: 'ocio', amountCents: 20000, percent: 20 },
  { id: 'others', amountCents: 20000, percent: 20 },
];

describe('ExpenseShareChart', () => {
  it('labels every slice in the legend, grouping the tail as "Resto"', () => {
    renderWithProviders(<ExpenseShareChart shares={SHARES} />);

    expect(screen.getByText('Alimentación')).toBeOnTheScreen();
    expect(screen.getByText('Ocio')).toBeOnTheScreen();
    expect(screen.getByText('Resto')).toBeOnTheScreen();
    // Amount + share of the biggest slice.
    expect(screen.getByText(/600,00.*·.*60 %/)).toBeOnTheScreen();
  });

  it('describes each slice with its percent for screen readers (color is never alone)', () => {
    renderWithProviders(<ExpenseShareChart shares={SHARES} />);
    expect(
      screen.getByLabelText('Alimentación: 60 por ciento de los gastos'),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Resto: 20 por ciento de los gastos')).toBeOnTheScreen();
  });
});
