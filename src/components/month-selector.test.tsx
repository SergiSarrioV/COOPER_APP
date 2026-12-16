import { formatMonthKey } from '@/utils/dates';
import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { MonthSelector } from './month-selector';

const MONTHS = ['2026-06', '2026-07'];

describe('MonthSelector', () => {
  it('renders one pill per month with its localized label', () => {
    renderWithProviders(<MonthSelector months={MONTHS} selected="2026-07" onSelect={() => {}} />);
    expect(screen.getByText(formatMonthKey('2026-06', 'es'))).toBeOnTheScreen();
    expect(screen.getByText(formatMonthKey('2026-07', 'es'))).toBeOnTheScreen();
  });

  it('calls onSelect with the monthKey the user taps', () => {
    const onSelect = jest.fn();
    renderWithProviders(<MonthSelector months={MONTHS} selected="2026-07" onSelect={onSelect} />);

    fireEvent.press(screen.getByText(formatMonthKey('2026-06', 'es')));
    expect(onSelect).toHaveBeenCalledWith('2026-06');
  });

  it('flags the selected pill for assistive tech', () => {
    renderWithProviders(<MonthSelector months={MONTHS} selected="2026-07" onSelect={() => {}} />);
    const selected = screen
      .getAllByRole('button')
      .filter((node) => node.props.accessibilityState?.selected === true);
    expect(selected).toHaveLength(1);
  });
});
