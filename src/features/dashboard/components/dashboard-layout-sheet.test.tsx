import {
  DEFAULT_DASHBOARD_LAYOUT,
  type DashboardLayout,
} from '@/core/finance';
import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { DashboardLayoutSheet } from './dashboard-layout-sheet';

describe('DashboardLayoutSheet', () => {
  it('lists sections with a pinned remaining row and drag handles', () => {
    const onChange = jest.fn<Promise<void>, [DashboardLayout]>();
    renderWithProviders(
      <DashboardLayoutSheet
        visible
        onClose={() => {}}
        layout={DEFAULT_DASHBOARD_LAYOUT}
        onChange={onChange}
      />,
    );

    expect(screen.getByText('Personalizar Panel')).toBeOnTheScreen();
    expect(screen.getByText('Dinero restante')).toBeOnTheScreen();
    expect(screen.getByText('Siempre visible')).toBeOnTheScreen();
    expect(screen.getByText('Presupuesto vs. Real')).toBeOnTheScreen();
    expect(screen.getByLabelText('Arrastrar Reparto de gastos')).toBeOnTheScreen();
    expect(screen.getByText('Gráficos')).toBeOnTheScreen();
    expect(screen.queryByLabelText(/Subir /)).toBeNull();
  });

  it('toggles a section visibility from the switch', () => {
    const onChange = jest.fn<Promise<void>, [DashboardLayout]>();
    renderWithProviders(
      <DashboardLayoutSheet
        visible
        onClose={() => {}}
        layout={DEFAULT_DASHBOARD_LAYOUT}
        onChange={onChange}
      />,
    );

    fireEvent(screen.getByLabelText('Mostrar u ocultar Reparto de gastos'), 'valueChange', false);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ hidden: expect.arrayContaining(['expenseShare', 'charts']) }),
    );
  });
});
