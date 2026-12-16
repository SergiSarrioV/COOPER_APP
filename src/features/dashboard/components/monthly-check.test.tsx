import type { MonthClose, MonthSummary } from '@/core/finance';
import { fireEvent, renderWithProviders, screen, waitFor } from '@/test/test-utils';

import { MonthlyCheck } from './monthly-check';

function makeSummary(over: Partial<MonthSummary> = {}): MonthSummary {
  return {
    monthKey: '2026-07',
    incomeCents: 300000,
    expenseCents: 100000,
    savingsCents: 50000,
    balanceCents: 200000,
    remainingCents: 150000,
    fixedExpenses: [],
    variableExpenses: [],
    incomes: [],
    savings: [],
    budgetUsage: { budgetedCents: 0, spentCents: 0, percent: null },
    pending: { count: 0, amountCents: 0 },
    overBudgetCategoryIds: [],
    ...over,
  };
}

const noop = async () => {};
const noopReminder = async () => true;

describe('MonthlyCheck', () => {
  it('shows an all-clear checklist when nothing is pending or over budget', () => {
    renderWithProviders(
      <MonthlyCheck
        summary={makeSummary()}
        close={null}
        closable={false}
        onCloseMonth={noop}
        reminderEnabled
        onEnableReminder={noopReminder}
      />,
    );

    expect(screen.getByText('Sin movimientos pendientes de pago')).toBeOnTheScreen();
    expect(screen.getByText('Todas las categorías dentro del presupuesto')).toBeOnTheScreen();
    expect(screen.getByText(/Dinero restante: 1\.?500,00/)).toBeOnTheScreen();
  });

  it('raises alerts for pending payments, over-budget categories and stale debts', () => {
    renderWithProviders(
      <MonthlyCheck
        summary={makeSummary({
          pending: { count: 2, amountCents: 5000 },
          overBudgetCategoryIds: ['ocio', 'salud'],
        })}
        close={null}
        closable={false}
        onCloseMonth={noop}
        reminderEnabled
        onEnableReminder={noopReminder}
        staleDebtCount={1}
      />,
    );

    expect(screen.getByText(/2 movimientos pendientes de pago \(.*50,00/)).toBeOnTheScreen();
    expect(screen.getByText('2 categorías por encima del presupuesto')).toBeOnTheScreen();
    expect(
      screen.getByText('1 deuda sin actualizar este mes: revísala en la Escalera.'),
    ).toBeOnTheScreen();
  });

  it('closes the month without setting anything aside when the user chooses so', async () => {
    const onCloseMonth = jest.fn(async () => {});
    renderWithProviders(
      <MonthlyCheck
        summary={makeSummary()}
        close={null}
        closable
        onCloseMonth={onCloseMonth}
        reminderEnabled
        onEnableReminder={noopReminder}
      />,
    );

    expect(screen.getByText(/Te han sobrado .*1\.?500,00.* este mes/)).toBeOnTheScreen();

    fireEvent.press(screen.getByText('Cerrar sin apartar'));
    await waitFor(() =>
      expect(onCloseMonth).toHaveBeenCalledWith(0, expect.stringContaining('Cierre de')),
    );
  });

  it('reports a closed month and offers the day-1 reminder', () => {
    const close: MonthClose = {
      monthKey: '2026-07',
      closedAt: '2026-08-01T09:00:00.000Z',
      savedCents: 20000,
      movementId: 'm1',
    };
    renderWithProviders(
      <MonthlyCheck
        summary={makeSummary()}
        close={close}
        closable={false}
        onCloseMonth={noop}
        reminderEnabled={false}
        onEnableReminder={noopReminder}
      />,
    );

    expect(screen.getByText(/Mes cerrado el/)).toBeOnTheScreen();
    expect(screen.getByText(/Apartaste .*200,00.* como ahorro al cerrar/)).toBeOnTheScreen();
    expect(
      screen.getByText('¿Te aviso el día 1 cuando se pueda cerrar el siguiente mes?'),
    ).toBeOnTheScreen();
  });
});
