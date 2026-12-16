import { renderWithProviders, screen } from '@/test/test-utils';

import { SavingsGoalProgressCard } from './savings-goal-progress-card';

// The progress bar springs with `ReduceMotion`, absent from the global mock.
jest.mock('react-native-reanimated', () => require('@/test/reanimated-mock'));

describe('SavingsGoalProgressCard', () => {
  it('shows progress toward the monthly goal and where the salary comes from', () => {
    renderWithProviders(
      <SavingsGoalProgressCard goalCents={40000} savedCents={20000} salarySource="closes" />,
    );

    expect(screen.getByText('Objetivo mensual de ahorro')).toBeOnTheScreen();
    expect(screen.getByText('50 %')).toBeOnTheScreen();
    expect(screen.getByText(/200,00.*de.*400,00/)).toBeOnTheScreen();
    expect(
      screen.getByText('Cuenta el ahorro registrado este mes; las retiradas restan.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Salario: mediana de tus cierres con nómina.')).toBeOnTheScreen();
  });

  it('celebrates once the goal is reached', () => {
    renderWithProviders(<SavingsGoalProgressCard goalCents={40000} savedCents={50000} />);

    expect(screen.getByText('125 %')).toBeOnTheScreen();
    expect(screen.getByText('Objetivo cumplido')).toBeOnTheScreen();
  });

  it('becomes a hint pointing at the Escalera when there is no salary', () => {
    renderWithProviders(<SavingsGoalProgressCard goalCents={null} savedCents={0} />);

    expect(screen.getByText('Objetivo mensual de ahorro')).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Añade tu salario neto en la Escalera y aquí verás cuánto te falta para tu objetivo mensual de ahorro.',
      ),
    ).toBeOnTheScreen();
  });
});
