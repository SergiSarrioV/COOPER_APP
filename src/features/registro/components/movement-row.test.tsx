import type { Movement } from '@/core/finance';
import { formatISODate } from '@/utils/dates';
import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { MovementRow } from './movement-row';

const EXPENSE: Movement = {
  id: 'm1',
  dateISO: '2026-07-08',
  type: 'expense',
  categoryId: 'alimentacion',
  concept: 'Compra semanal',
  amountCents: 1250,
  status: 'paid',
};

describe('MovementRow', () => {
  it('renders the concept, the category · date detail and the euro amount, and opens on tap', () => {
    const onPress = jest.fn();
    renderWithProviders(<MovementRow movement={EXPENSE} onPress={onPress} />);

    expect(screen.getByText('Compra semanal')).toBeOnTheScreen();
    // Category label + the day/month/year date share one detail line.
    const detail = screen.getByText(/Alimentación/);
    expect(detail).toHaveTextContent(new RegExp(formatISODate('2026-07-08'))); // 8/7/2026
    // 1250 cents → 12,50 €, prefixed by the expense minus sign.
    expect(screen.getByText(/12,50/)).toBeOnTheScreen();

    fireEvent.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalledWith(EXPENSE);
  });

  it('shows income with a plus sign', () => {
    const income: Movement = {
      ...EXPENSE,
      type: 'income',
      categoryId: 'salario',
      concept: 'Nómina',
      amountCents: 120000,
    };
    renderWithProviders(<MovementRow movement={income} onPress={() => {}} />);

    expect(screen.getByText('Nómina')).toBeOnTheScreen();
    // 120000 cents → 1200,00 € (no thousands separator under Node ICU) with '+'.
    expect(screen.getByText(/^\+ 1\.?200,00/)).toBeOnTheScreen();
  });

  it('flags an over-budget expense with a marker and a spoken warning', () => {
    renderWithProviders(<MovementRow movement={EXPENSE} onPress={() => {}} overBudget />);

    // The amount carries the "!" over-budget marker...
    expect(screen.getByText(/12,50/)).toHaveTextContent(/!/);
    // ...and screen readers hear why.
    expect(screen.getByLabelText(/supera su presupuesto/)).toBeOnTheScreen();
  });

  it('marks a pending movement in its detail line', () => {
    const pending: Movement = { ...EXPENSE, status: 'pending' };
    renderWithProviders(<MovementRow movement={pending} onPress={() => {}} />);

    expect(screen.getByText(/Pendiente/)).toBeOnTheScreen();
  });
});
