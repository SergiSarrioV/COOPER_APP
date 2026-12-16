import { act, renderWithProviders, screen } from '@/test/test-utils';

import { AnimatedMoneyText } from './animated-money-text';

describe('AnimatedMoneyText', () => {
  it('renders the formatted amount for the given cents', () => {
    renderWithProviders(<AnimatedMoneyText amountCents={12_500} type="smallBold" />);

    expect(screen.getByText(/125,00/)).toBeOnTheScreen();
  });

  it('settles on the new amount when cents change', () => {
    const { rerender } = renderWithProviders(
      <AnimatedMoneyText amountCents={1_000} type="subtitle" />,
    );
    expect(screen.getByText(/10,00/)).toBeOnTheScreen();

    act(() => {
      rerender(<AnimatedMoneyText amountCents={2_500} type="subtitle" />);
    });

    expect(screen.getByText(/25,00/)).toBeOnTheScreen();
  });
});
