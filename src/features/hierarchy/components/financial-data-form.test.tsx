import type { DerivedProfile } from '@/core/hierarchy';
import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { FinancialDataForm } from './financial-data-form';

/** A brand-new user: nothing measured yet, so essentials must be typed. */
const NO_PROFILE: DerivedProfile = {
  salaryCents: null,
  salarySource: null,
  salaryMonthCount: 0,
  essentialExpensesCents: null,
  essentialMonthCount: 0,
  investsMonthly: null,
  investsMonthCount: 0,
};

describe('FinancialDataForm', () => {
  it('saves typed essentials and savings, leaving optional fields automatic', () => {
    const onSave = jest.fn();
    renderWithProviders(
      <FinancialDataForm
        initialSnapshot={null}
        profile={NO_PROFILE}
        onSave={onSave}
        onCancel={() => {}}
      />,
    );

    expect(screen.getByText('Tus datos')).toBeOnTheScreen();

    fireEvent.changeText(screen.getByLabelText('Gastos esenciales al mes'), '1000');
    fireEvent.changeText(screen.getByLabelText('Ahorros de partida · opcional'), '500');
    fireEvent.press(screen.getByText('Guardar'));

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        monthlyExpensesCents: 100_000,
        savingsCents: 50_000,
        monthlySalaryCents: null,
        investsMonthly: null,
      }),
    );
  });

  it('requires essential expenses when nothing has been measured yet', () => {
    const onSave = jest.fn();
    renderWithProviders(
      <FinancialDataForm
        initialSnapshot={null}
        profile={NO_PROFILE}
        onSave={onSave}
        onCancel={() => {}}
      />,
    );

    fireEvent.press(screen.getByText('Guardar'));

    expect(onSave).not.toHaveBeenCalled();
    expect(
      screen.getByText(
        'Necesitamos tus gastos esenciales: aún no hay meses cerrados para calcularlos.',
      ),
    ).toBeOnTheScreen();
  });

  it('records the invests choice the user forces to "yes"', () => {
    const onSave = jest.fn();
    renderWithProviders(
      <FinancialDataForm
        initialSnapshot={null}
        profile={NO_PROFILE}
        onSave={onSave}
        onCancel={() => {}}
      />,
    );

    fireEvent.changeText(screen.getByLabelText('Gastos esenciales al mes'), '1000');
    fireEvent.press(screen.getByText('Sí'));
    fireEvent.press(screen.getByText('Guardar'));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ investsMonthly: true, monthlyExpensesCents: 100_000 }),
    );
  });

  it('keeps educational paragraphs off-screen on cold start', () => {
    renderWithProviders(
      <FinancialDataForm
        initialSnapshot={null}
        profile={NO_PROFILE}
        onSave={() => {}}
        onCancel={() => {}}
      />,
    );

    expect(screen.queryByText(/después de impuestos/i)).toBeNull();
    expect(screen.queryByText(/vivienda, comida/i)).toBeNull();
    expect(screen.queryByText(/antes de COOPER/i)).toBeNull();
    expect(screen.getByText('Aún sin cierres para medirlo.')).toBeOnTheScreen();
  });
});
