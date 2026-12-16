import type { CategorySummary } from '@/core/finance';
import { fireEvent, renderWithProviders, screen, waitFor } from '@/test/test-utils';

import { CategoryRow } from './category-row';

// The row's mini-bar reads `ReduceMotion`, absent from the global mock.
jest.mock('react-native-reanimated', () => require('@/test/reanimated-mock'));

const OVER_BUDGET: CategorySummary = {
  categoryId: 'alimentacion',
  actualCents: 12000,
  budgetCents: 10000,
  deviationCents: 2000,
};

describe('CategoryRow', () => {
  it('shows the category, its real spend and an over-budget deviation chip', () => {
    renderWithProviders(<CategoryRow summary={OVER_BUDGET} onSaveBudget={jest.fn()} />);

    expect(screen.getByText('Alimentación')).toBeOnTheScreen();
    expect(screen.getByText(/120,00/)).toBeOnTheScreen(); // actual
    expect(screen.queryByText(/Ppto: 100,00/)).toBeNull(); // planned lives in a11y
    expect(screen.getByText(/\+20,00/)).toBeOnTheScreen(); // deviation chip
  });

  it('opens the budget editor and saves the amount the user types', async () => {
    const onSaveBudget = jest.fn(async () => {});
    renderWithProviders(<CategoryRow summary={OVER_BUDGET} onSaveBudget={onSaveBudget} />);

    fireEvent.press(screen.getByLabelText('Editar presupuesto de Alimentación'));
    // The editor is now open on this category.
    expect(screen.getByText('Presupuesto de Alimentación')).toBeOnTheScreen();

    fireEvent.changeText(screen.getByLabelText('Presupuesto de Alimentación'), '150');
    fireEvent.press(screen.getByText('Guardar'));

    await waitFor(() => expect(onSaveBudget).toHaveBeenCalledWith(15000));
  });

  it('marks the row with the Auto badge while Cooper manages its budget', () => {
    renderWithProviders(<CategoryRow summary={OVER_BUDGET} onSaveBudget={jest.fn()} auto />);
    expect(screen.getByText('Auto')).toBeOnTheScreen();
  });

  it('keeps a no-budget row to a single line (status only in a11y)', () => {
    const noBudget: CategorySummary = {
      categoryId: 'ocio',
      actualCents: 5000,
      budgetCents: null,
      deviationCents: null,
    };
    renderWithProviders(<CategoryRow summary={noBudget} onSaveBudget={jest.fn()} />);

    expect(screen.getByText('Ocio')).toBeOnTheScreen();
    expect(screen.getByText(/50,00/)).toBeOnTheScreen();
    expect(screen.queryByText('Sin presupuesto')).toBeNull();
    expect(screen.getByHintText(/Sin presupuesto/)).toBeOnTheScreen();
  });
});
