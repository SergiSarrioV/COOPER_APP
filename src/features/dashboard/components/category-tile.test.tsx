import type { CategorySummary } from '@/core/finance';
import { fireEvent, renderWithProviders, screen, waitFor } from '@/test/test-utils';

import { CategoryTile } from './category-tile';

jest.mock('react-native-reanimated', () => require('@/test/reanimated-mock'));

const OVER_BUDGET: CategorySummary = {
  categoryId: 'alimentacion',
  actualCents: 12000,
  budgetCents: 10000,
  deviationCents: 2000,
};

describe('CategoryTile', () => {
  it('shows name, amount and deviation on a tap target', () => {
    renderWithProviders(<CategoryTile summary={OVER_BUDGET} onSaveBudget={jest.fn()} />);

    expect(screen.getByText('Alimentación')).toBeOnTheScreen();
    expect(screen.getByText(/120,00/)).toBeOnTheScreen();
    expect(screen.getByText(/\+20,00/)).toBeOnTheScreen();
    expect(screen.getByLabelText('Editar presupuesto de Alimentación')).toBeOnTheScreen();
  });

  it('opens the editor and saves a new budget', async () => {
    const onSaveBudget = jest.fn(async () => {});
    renderWithProviders(<CategoryTile summary={OVER_BUDGET} onSaveBudget={onSaveBudget} />);

    fireEvent.press(screen.getByLabelText('Editar presupuesto de Alimentación'));
    expect(screen.getByText('Presupuesto de Alimentación')).toBeOnTheScreen();

    fireEvent.changeText(screen.getByLabelText('Presupuesto de Alimentación'), '150');
    fireEvent.press(screen.getByText('Guardar'));

    await waitFor(() => expect(onSaveBudget).toHaveBeenCalledWith(15000));
  });
});
