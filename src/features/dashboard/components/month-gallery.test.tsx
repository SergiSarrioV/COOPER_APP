import type { AccumulatedPoint, MonthTotals } from '@/core/finance';
import { formatMonthKey } from '@/utils/dates';
import { fireEvent, renderWithProviders, screen, within } from '@/test/test-utils';

import { MonthGallery } from './month-gallery';

const SERIES: MonthTotals[] = [
  { monthKey: '2026-06', incomeCents: 300000, expenseCents: 100000, savingsCents: 50000, remainingCents: 150000 },
  { monthKey: '2026-07', incomeCents: 200000, expenseCents: 120000, savingsCents: 0, remainingCents: 80000 },
];

describe('MonthGallery', () => {
  it('renders one card per month with its label and remaining money', () => {
    renderWithProviders(<MonthGallery series={SERIES} selected="2026-07" onSelect={() => {}} />);

    expect(screen.getByText(formatMonthKey('2026-06', 'es'))).toBeOnTheScreen();
    expect(screen.getByText(formatMonthKey('2026-07', 'es'))).toBeOnTheScreen();
    expect(screen.getByText(/800,00/)).toBeOnTheScreen(); // July remaining
    // "Dinero restante" caption on every card.
    expect(screen.getAllByText('Dinero restante')).toHaveLength(2);
  });

  it('selects the month whose card the user taps', () => {
    const onSelect = jest.fn();
    renderWithProviders(<MonthGallery series={SERIES} selected="2026-07" onSelect={onSelect} />);

    fireEvent.press(screen.getByLabelText(`Ver el resumen de ${formatMonthKey('2026-06', 'es')}`));
    expect(onSelect).toHaveBeenCalledWith('2026-06');
  });

  it('flags exactly the selected card for assistive tech', () => {
    renderWithProviders(<MonthGallery series={SERIES} selected="2026-07" onSelect={() => {}} />);

    const selected = screen
      .getAllByRole('button')
      .filter((node) => node.props.accessibilityState?.selected === true);
    expect(selected).toHaveLength(1);
    expect(within(selected[0]).getByText(formatMonthKey('2026-07', 'es'))).toBeOnTheScreen();
  });

  it('shows the running accumulated balance when supplied', () => {
    const accumulated: AccumulatedPoint[] = [
      { monthKey: '2026-07', netCents: 80000, balanceCents: 250000 },
    ];
    renderWithProviders(
      <MonthGallery
        series={SERIES}
        accumulated={accumulated}
        selected="2026-07"
        onSelect={() => {}}
      />,
    );

    expect(screen.getByText(/Acum\.: 2\.?500,00/)).toBeOnTheScreen();
  });
});
