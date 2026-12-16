import type { Debt } from '@/core/debts';
import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { DebtRow } from './debt-row';

// The row renders LevelProgressBar, which reads `ReduceMotion.System` — a
// field the global reanimated mock omits. Opt into the superset mock.
jest.mock('react-native-reanimated', () => require('@/test/reanimated-mock'));

/** updatedAt = now so the row never shows a staleness caption. */
function debt(overrides: Partial<Debt> = {}): Debt {
  return {
    id: 'd1',
    name: 'Tarjeta',
    outstandingCents: 50_000,
    originalCents: 100_000,
    monthlyPaymentCents: null,
    dueMonthKey: null,
    expensive: true,
    settled: false,
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('DebtRow', () => {
  it('shows the name, outstanding amount and the expensive chip', () => {
    renderWithProviders(<DebtRow debt={debt()} onEdit={() => {}} />);

    expect(screen.getByText('Tarjeta')).toBeOnTheScreen();
    expect(screen.getByText(/500,00/)).toBeOnTheScreen();
    expect(screen.getByText('Cara')).toBeOnTheScreen();
    // The composed a11y label speaks the paid ratio the flattened bar can't.
    expect(screen.getByLabelText(/Tarjeta.*Pagado el 50 %/)).toBeOnTheScreen();
  });

  it('calls onEdit with the debt when the row is tapped', () => {
    const onEdit = jest.fn();
    const d = debt();
    renderWithProviders(<DebtRow debt={d} onEdit={onEdit} />);

    fireEvent.press(screen.getByText('Tarjeta'));
    expect(onEdit).toHaveBeenCalledWith(d);
  });

  it('marks a settled debt and hides its outstanding amount', () => {
    renderWithProviders(<DebtRow debt={debt({ settled: true })} onEdit={() => {}} />);

    expect(screen.getByText('Tarjeta')).toBeOnTheScreen();
    expect(screen.getByText('Liquidada')).toBeOnTheScreen();
    expect(screen.queryByText(/500,00/)).toBeNull();
    expect(screen.queryByText('Cara')).toBeNull();
  });
});
