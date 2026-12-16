import type { BudgetUsage } from '@/core/finance';
import { renderWithProviders, screen } from '@/test/test-utils';

import { BudgetUsageCard } from './budget-usage-card';

// The global reanimated mock omits `ReduceMotion`, which this card reads.
jest.mock('react-native-reanimated', () => require('@/test/reanimated-mock'));

describe('BudgetUsageCard', () => {
  it('shows the percentage used and the spent / budgeted detail', () => {
    const usage: BudgetUsage = { budgetedCents: 100000, spentCents: 80000, percent: 80 };
    renderWithProviders(<BudgetUsageCard usage={usage} />);

    expect(screen.getByText('Presupuesto usado')).toBeOnTheScreen();
    expect(screen.getByText('80 %')).toBeOnTheScreen();
    // Spent ticks via AnimatedMoneyText; budget stays a sibling label.
    expect(screen.getByText(/800,00/)).toBeOnTheScreen();
    expect(screen.getByText(/\/ 1\.?000,00/)).toBeOnTheScreen();
  });

  it('flags an over-budget month past 100 %', () => {
    const usage: BudgetUsage = { budgetedCents: 100000, spentCents: 130000, percent: 130 };
    renderWithProviders(<BudgetUsageCard usage={usage} />);

    expect(screen.getByText('130 %')).toBeOnTheScreen();
    expect(screen.getByLabelText('Presupuesto usado: 130 %')).toBeOnTheScreen();
  });

  it('says nothing is budgeted when there is no percent', () => {
    const usage: BudgetUsage = { budgetedCents: 0, spentCents: 0, percent: null };
    renderWithProviders(<BudgetUsageCard usage={usage} />);

    expect(screen.getByText('Sin presupuestos este mes')).toBeOnTheScreen();
    expect(screen.getByLabelText('Sin presupuestos este mes')).toBeOnTheScreen();
  });
});
