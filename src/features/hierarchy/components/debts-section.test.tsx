import type { Debt } from '@/core/debts';
import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { DebtsSection } from './debts-section';

function debt(overrides: Partial<Debt> = {}): Debt {
  return {
    id: 'd1',
    name: 'Tarjeta',
    outstandingCents: 100_000,
    originalCents: null,
    monthlyPaymentCents: 50_000,
    dueMonthKey: null,
    expensive: true,
    settled: false,
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

const noop = async () => {};

describe('DebtsSection', () => {
  it('celebrates the cleared level and offers to add a debt when the list is empty', () => {
    renderWithProviders(
      <DebtsSection debts={[]} onSaveDebt={noop} onRemoveDebt={noop} />,
    );

    expect(
      screen.getByText('No tienes deudas registradas. Este nivel está superado.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Añadir deuda')).toBeOnTheScreen();
  });

  it('headlines the debt-free month and lists the debt when a payment is known', () => {
    renderWithProviders(
      <DebtsSection debts={[debt()]} onSaveDebt={noop} onRemoveDebt={noop} />,
    );

    expect(screen.getByText(/Libre de deudas caras en/)).toBeOnTheScreen();
    expect(screen.getByText('Tarjeta')).toBeOnTheScreen();
  });

  it('opens the inline add form and hides the add button', () => {
    renderWithProviders(
      <DebtsSection debts={[]} onSaveDebt={noop} onRemoveDebt={noop} />,
    );

    fireEvent.press(screen.getByText('Añadir deuda'));

    expect(screen.getByText('Nueva deuda')).toBeOnTheScreen();
    expect(screen.queryByText('Añadir deuda')).toBeNull();
  });
});
