import { todayISO } from '@/utils/dates';
import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { MovementForm } from './movement-form';

/** Fill the shared required fields of a NEW expense and submit. */
function fillAndSave(concept: string, amount: string) {
  fireEvent.press(screen.getByText('Alimentación'));
  fireEvent.changeText(screen.getByLabelText('Concepto'), concept);
  fireEvent.changeText(screen.getByLabelText('Importe'), amount);
  fireEvent.press(screen.getByText('Guardar'));
}

describe('MovementForm', () => {
  it('submits the amount parsed to INTEGER CENTS with the chosen type and category', () => {
    const today = todayISO(); // the date field is prefilled with today
    const onSave = jest.fn();
    renderWithProviders(
      <MovementForm initialMovement={null} debts={[]} onSave={onSave} onCancel={() => {}} />,
    );

    fillAndSave('Compra semanal', '12,50');

    expect(onSave).toHaveBeenCalledTimes(1);
    const [draft, recurrence] = onSave.mock.calls[0];
    expect(draft).toEqual(
      expect.objectContaining({
        dateISO: today,
        type: 'expense',
        categoryId: 'alimentacion',
        concept: 'Compra semanal',
        amountCents: 1250, // 12,50 € → 1250 cents
        status: 'paid', // "Pagado" is on by default
      }),
    );
    expect(draft.debtId).toBeUndefined();
    expect(recurrence).toBeNull(); // one-off, not a "fijo"
  });

  it('swaps the available categories when the type changes (dependent lists)', () => {
    renderWithProviders(
      <MovementForm initialMovement={null} debts={[]} onSave={() => {}} onCancel={() => {}} />,
    );

    // Expense is the default type: its categories show, income's do not.
    expect(screen.getByText('Alimentación')).toBeOnTheScreen();
    expect(screen.queryByText('Salario')).toBeNull();

    fireEvent.press(screen.getByText('Ingreso'));

    // Now the income catalog is offered instead.
    expect(screen.getByText('Salario')).toBeOnTheScreen();
    expect(screen.queryByText('Alimentación')).toBeNull();
  });

  it('records a movement as pending when "Pagado" is switched off', () => {
    const onSave = jest.fn();
    renderWithProviders(
      <MovementForm initialMovement={null} debts={[]} onSave={onSave} onCancel={() => {}} />,
    );

    fireEvent.press(screen.getByText('Alimentación'));
    fireEvent.changeText(screen.getByLabelText('Concepto'), 'Recibo de luz');
    fireEvent.changeText(screen.getByLabelText('Importe'), '30');
    fireEvent(screen.getByLabelText('Pagado'), 'valueChange', false);
    fireEvent.press(screen.getByText('Guardar'));

    const [draft] = onSave.mock.calls[0];
    expect(draft.status).toBe('pending');
    expect(draft.amountCents).toBe(3000); // 30 € → 3000 cents
  });

  it('keeps the movement and shows errors when required fields are missing', () => {
    const onSave = jest.fn();
    renderWithProviders(
      <MovementForm initialMovement={null} debts={[]} onSave={onSave} onCancel={() => {}} />,
    );

    // No category, concept or amount yet — saving must not fire onSave.
    fireEvent.press(screen.getByText('Guardar'));

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText('Elige una categoría.')).toBeOnTheScreen();
    expect(screen.getByText('Escribe un concepto.')).toBeOnTheScreen();
    expect(screen.getByText('Introduce un importe válido mayor que cero.')).toBeOnTheScreen();
  });

  it('keeps educational help off-screen (hints + placeholders only)', () => {
    renderWithProviders(
      <MovementForm initialMovement={null} debts={[]} onSave={() => {}} onCancel={() => {}} />,
    );

    expect(screen.queryByText(/las barras se ponen solas/i)).toBeNull();
    expect(screen.queryByText(/Breve descripción/i)).toBeNull();
    expect(screen.queryByText(/Check mensual/i)).toBeNull();
    expect(screen.queryByText(/Se crea solo cada mes/i)).toBeNull();
    expect(screen.getByPlaceholderText('Compra semanal…')).toBeOnTheScreen();
  });
});
