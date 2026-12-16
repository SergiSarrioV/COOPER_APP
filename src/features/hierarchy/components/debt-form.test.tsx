import type { Debt } from '@/core/debts';
import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { DebtForm } from './debt-form';

describe('DebtForm', () => {
  it('saves a new debt with the amount parsed to integer cents', () => {
    const onSave = jest.fn();
    renderWithProviders(
      <DebtForm initialDebt={null} onSave={onSave} onCancel={() => {}} />,
    );

    expect(screen.getByText('Nueva deuda')).toBeOnTheScreen();

    fireEvent.changeText(screen.getByLabelText('Nombre'), 'Tarjeta');
    // "1.234,56" € → 123456 cents.
    fireEvent.changeText(screen.getByLabelText('Pendiente por pagar'), '1.234,56');
    fireEvent.press(screen.getByText('Guardar'));

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Tarjeta',
        outstandingCents: 123_456,
        expensive: true,
        settled: false,
      }),
    );
  });

  it('blocks the save and shows an error when the outstanding amount is empty', () => {
    const onSave = jest.fn();
    renderWithProviders(
      <DebtForm initialDebt={null} onSave={onSave} onCancel={() => {}} />,
    );

    fireEvent.press(screen.getByText('Guardar'));

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText('Indica cuánto te queda por pagar.')).toBeOnTheScreen();
  });

  it('calls onCancel when the user dismisses the editor', () => {
    const onCancel = jest.fn();
    renderWithProviders(
      <DebtForm initialDebt={null} onSave={() => {}} onCancel={onCancel} />,
    );

    fireEvent.press(screen.getByText('Cancelar'));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('prefills the editor and titles it for an existing debt', () => {
    const debt: Debt = {
      id: 'd1',
      name: 'Préstamo coche',
      outstandingCents: 500_000,
      originalCents: 800_000,
      monthlyPaymentCents: null,
      dueMonthKey: null,
      expensive: true,
      settled: false,
      updatedAt: '2026-07-01T00:00:00.000Z',
    };
    renderWithProviders(<DebtForm initialDebt={debt} onSave={() => {}} onCancel={() => {}} />);

    expect(screen.getByText('Editar deuda')).toBeOnTheScreen();
    expect(screen.getByDisplayValue('Préstamo coche')).toBeOnTheScreen();
  });
});
