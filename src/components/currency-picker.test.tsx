import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { CurrencyPicker } from './currency-picker';

const PAIR = ['EUR', 'USD'] as const;

describe('CurrencyPicker', () => {
  it('shows the selected code and its localized name on the chip', () => {
    renderWithProviders(
      <CurrencyPicker label="De" currencies={PAIR} selected="EUR" onSelect={() => {}} />,
    );
    expect(screen.getByText('EUR')).toBeOnTheScreen();
    expect(screen.getByText('Euro')).toBeOnTheScreen();
  });

  it('opens the picker and calls onSelect with the currency the user chooses', () => {
    const onSelect = jest.fn();
    renderWithProviders(
      <CurrencyPicker label="De" currencies={PAIR} selected="EUR" onSelect={onSelect} />,
    );

    // The list is hidden until the chip is tapped.
    expect(screen.queryByText('Elige la moneda')).toBeNull();

    fireEvent.press(screen.getByLabelText('De: Euro'));
    expect(screen.getByText('Elige la moneda')).toBeOnTheScreen();

    fireEvent.press(screen.getByText('Dólar estadounidense'));
    expect(onSelect).toHaveBeenCalledWith('USD');
  });

  it('can resolve names from the finance catalog', () => {
    renderWithProviders(
      <CurrencyPicker
        label="Moneda"
        currencies={PAIR}
        selected="EUR"
        onSelect={() => {}}
        nameNamespace="finance"
      />,
    );
    expect(screen.getByLabelText('Moneda: Euro')).toBeOnTheScreen();
  });
});
