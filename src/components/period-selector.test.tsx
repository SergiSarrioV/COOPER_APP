import { fireEvent, renderWithProviders, screen, within } from '@/test/test-utils';

import { PeriodSelector } from './period-selector';

describe('PeriodSelector', () => {
  it('shows the three localized segments', () => {
    renderWithProviders(<PeriodSelector selected="month" onSelect={() => {}} />);
    expect(screen.getByText('Día')).toBeOnTheScreen();
    expect(screen.getByText('Semana')).toBeOnTheScreen();
    expect(screen.getByText('Mes')).toBeOnTheScreen();
  });

  it('calls onSelect with the option the user taps', () => {
    const onSelect = jest.fn();
    renderWithProviders(<PeriodSelector selected="month" onSelect={onSelect} />);

    fireEvent.press(screen.getByText('Semana'));
    expect(onSelect).toHaveBeenCalledWith('week');
  });

  it('marks exactly the selected segment for assistive tech', () => {
    renderWithProviders(<PeriodSelector selected="week" onSelect={() => {}} />);
    const selected = screen
      .getAllByRole('button')
      .filter((node) => node.props.accessibilityState?.selected === true);

    expect(selected).toHaveLength(1);
    expect(within(selected[0]).getByText('Semana')).toBeOnTheScreen();
  });
});
