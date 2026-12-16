import type { AutoBudgetPlan } from '@/core/finance';
import { fireEvent, renderWithProviders, screen, waitFor } from '@/test/test-utils';

import { AutoBudgetSheet } from './auto-budget-sheet';

function makePlan(over: Partial<AutoBudgetPlan> = {}): AutoBudgetPlan {
  return {
    monthKey: '2026-07',
    budgets: [{ monthKey: '2026-07', categoryId: 'vivienda', amountCents: 80000 }],
    managedCategoryIds: ['vivienda'],
    salaryCents: 200000,
    salaryOrigin: 'fallback',
    exhaustedBuckets: [],
    ...over,
  };
}

describe('AutoBudgetSheet', () => {
  it('shows the 50/30/20 buckets, the salary line and the amount Cooper derived', () => {
    renderWithProviders(
      <AutoBudgetSheet
        visible
        onClose={() => {}}
        plan={makePlan()}
        selectedIds={['vivienda']}
        onChange={jest.fn()}
      />,
    );

    expect(screen.getByText('Presupuestos automáticos')).toBeOnTheScreen();
    expect(screen.getByText('Necesidades · 50 %')).toBeOnTheScreen();
    expect(screen.getByText('Deseos · 30 %')).toBeOnTheScreen();
    expect(screen.getByText(/Con tu salario estimado: .*2\.?000,00/)).toBeOnTheScreen();
    expect(screen.getByText(/Cooper: 800,00/)).toBeOnTheScreen();
  });

  it('persists the new selection when a category switch is toggled off', async () => {
    const onChange = jest.fn(async () => {});
    renderWithProviders(
      <AutoBudgetSheet
        visible
        onClose={() => {}}
        plan={makePlan()}
        selectedIds={['vivienda']}
        onChange={onChange}
      />,
    );

    fireEvent(
      screen.getByLabelText('Presupuesto automático de Vivienda'),
      'valueChange',
      false,
    );
    await waitFor(() => expect(onChange).toHaveBeenCalledWith([]));
  });

  it('closes when the user is done', () => {
    const onClose = jest.fn();
    renderWithProviders(
      <AutoBudgetSheet
        visible
        onClose={onClose}
        plan={makePlan()}
        selectedIds={['vivienda']}
        onChange={jest.fn()}
      />,
    );

    fireEvent.press(screen.getByText('Hecho'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('softly warns when there is no salary and a bucket is exhausted', () => {
    renderWithProviders(
      <AutoBudgetSheet
        visible
        onClose={() => {}}
        plan={makePlan({ salaryCents: null, salaryOrigin: null, exhaustedBuckets: ['wants'] })}
        selectedIds={[]}
        onChange={jest.fn()}
      />,
    );

    expect(
      screen.getByText(
        'Registra tu nómina en el Registro (o tu salario en la Escalera) para que Cooper pueda calcular presupuestos.',
      ),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Tus presupuestos manuales ya usan todo el 30 % de deseos; Cooper no tiene margen que repartir ahí.',
      ),
    ).toBeOnTheScreen();
  });
});
