import type { MonthTotals } from '@/core/finance';
import { formatMonthKeyShort } from '@/utils/dates';
import { renderWithProviders, screen } from '@/test/test-utils';

import { ColumnsChart } from './columns-chart';

// Each column springs with `ReduceMotion`, absent from the global mock.
jest.mock('react-native-reanimated', () => require('@/test/reanimated-mock'));

const SERIES: MonthTotals[] = [
  { monthKey: '2026-05', incomeCents: 200000, expenseCents: 150000, savingsCents: 0, remainingCents: 50000 },
  { monthKey: '2026-06', incomeCents: 300000, expenseCents: 100000, savingsCents: 0, remainingCents: 200000 },
];

describe('ColumnsChart', () => {
  it('labels the two series in the legend', () => {
    renderWithProviders(<ColumnsChart series={SERIES} />);
    expect(screen.getByText('Ingresos')).toBeOnTheScreen();
    expect(screen.getByText('Gastos')).toBeOnTheScreen();
  });

  it('shows a short label under each month', () => {
    renderWithProviders(<ColumnsChart series={SERIES} />);
    expect(screen.getByText(formatMonthKeyShort('2026-05', 'es'))).toBeOnTheScreen();
    expect(screen.getByText(formatMonthKeyShort('2026-06', 'es'))).toBeOnTheScreen();
  });

  it('exposes income and expense per month to screen readers', () => {
    renderWithProviders(<ColumnsChart series={SERIES} />);
    // One accessible group per month, each carrying both figures.
    const groups = screen.getAllByLabelText(/ingresos .+ gastos/);
    expect(groups).toHaveLength(2);
  });
});
