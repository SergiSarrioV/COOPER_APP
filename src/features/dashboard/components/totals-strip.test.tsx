import { renderWithProviders, screen } from '@/test/test-utils';

import { TotalsStrip } from './totals-strip';

describe('TotalsStrip', () => {
  it('renders each total as a compact labeled cell', () => {
    renderWithProviders(
      <TotalsStrip
        items={[
          { labelKey: 'income', amountCents: 100000 },
          { labelKey: 'expense', amountCents: 40000 },
          { labelKey: 'savings', amountCents: 20000 },
        ]}
      />,
    );

    expect(screen.getByText('Ingresos')).toBeOnTheScreen();
    expect(screen.getByText('Gastos')).toBeOnTheScreen();
    expect(screen.getByText('Ahorros')).toBeOnTheScreen();
    expect(screen.getByLabelText(/Ingresos:.*1\.?000,00/)).toBeOnTheScreen();
    expect(screen.getByLabelText(/Gastos:.*400,00/)).toBeOnTheScreen();
    expect(screen.getByLabelText(/Ahorros:.*200,00/)).toBeOnTheScreen();
  });
});
