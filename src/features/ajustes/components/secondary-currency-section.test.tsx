import { renderWithProviders, screen, within } from '@/test/test-utils';

import { SecondaryCurrencySection } from './secondary-currency-section';

describe('SecondaryCurrencySection', () => {
  it('offers "Ninguna" plus the currency picker, with "Ninguna" selected by default', () => {
    renderWithProviders(<SecondaryCurrencySection />);

    expect(screen.getByText('Moneda secundaria')).toBeOnTheScreen();
    expect(screen.queryByText(/tus movimientos siguen en EUR/)).toBeNull();

    // While off, the picker suggests the app's daily pair (EUR → NOK).
    expect(screen.getByText('NOK')).toBeOnTheScreen();
    expect(screen.getByText('Corona noruega')).toBeOnTheScreen();

    // With no secondary currency set, "Ninguna" is the selected chip.
    const selected = screen
      .getAllByRole('button')
      .filter((node) => node.props.accessibilityState?.selected === true);
    expect(selected).toHaveLength(1);
    expect(within(selected[0]).getByText('Ninguna')).toBeOnTheScreen();
  });

  it('shows the chosen secondary currency as the active selection', () => {
    renderWithProviders(<SecondaryCurrencySection />, {
      settings: { secondaryCurrency: 'USD' },
    });

    expect(screen.getByText('USD')).toBeOnTheScreen();
    expect(screen.getByText('Dólar estadounidense')).toBeOnTheScreen();

    // Now the picker chip is the selected one, not "Ninguna".
    const selected = screen
      .getAllByRole('button')
      .filter((node) => node.props.accessibilityState?.selected === true);
    expect(selected).toHaveLength(1);
    expect(within(selected[0]).queryByText('Ninguna')).toBeNull();
  });
});
