import { renderWithProviders, screen } from '@/test/test-utils';

import { TotalCard } from './total-card';

describe('TotalCard', () => {
  it('shows the localized label and the amount the user should read', () => {
    renderWithProviders(<TotalCard labelKey="remaining" amountCents={123456} />);

    // The user sees the Spanish label and the euro-formatted amount.
    expect(screen.getByText('Dinero restante')).toBeOnTheScreen();
    expect(screen.getByText(/1\.?234,56/)).toBeOnTheScreen();
  });

  it('renders the informational subtitle when given one', () => {
    renderWithProviders(
      <TotalCard labelKey="remaining" amountCents={5000} subtitle="≈ 500 kr" />,
    );

    expect(screen.getByText('≈ 500 kr')).toBeOnTheScreen();
  });

  it('exposes a combined accessibility label (label + amount) for screen readers', () => {
    renderWithProviders(<TotalCard labelKey="expense" amountCents={2500} />);

    // The whole card is one accessible node: "Gastos: 25,00 €".
    expect(screen.getByLabelText(/Gastos:.*25,00/)).toBeOnTheScreen();
  });
});
