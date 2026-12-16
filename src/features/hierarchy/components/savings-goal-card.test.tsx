import { renderWithProviders, screen } from '@/test/test-utils';

import { SavingsGoalCard } from './savings-goal-card';

describe('SavingsGoalCard', () => {
  it('shows the 20% rule caption and one cell per horizon', () => {
    // 2.000,00 €/month → 20% = 400,00 €/month.
    renderWithProviders(<SavingsGoalCard monthlySalaryCents={200_000} />);

    expect(
      screen.getByText('20 % del salario · 50/30/20'),
    ).toBeOnTheScreen();

    expect(screen.getByText('Al mes')).toBeOnTheScreen();
    expect(screen.getByText('Al trimestre')).toBeOnTheScreen();
    expect(screen.getByText('Al semestre')).toBeOnTheScreen();
    expect(screen.getByText('Al año')).toBeOnTheScreen();

    // Each cell is one accessible node "label: amount".
    expect(screen.getByLabelText(/Al mes:.*400,00/)).toBeOnTheScreen();
  });

  it('falls back to a hint pointing at the data form without a salary', () => {
    renderWithProviders(<SavingsGoalCard monthlySalaryCents={null} />);

    expect(
      screen.getByText(
        'Añade el salario en «Editar» para ver el objetivo.',
      ),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Al mes')).toBeNull();
  });
});
