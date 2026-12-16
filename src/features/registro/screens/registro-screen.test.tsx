/**
 * Smoke test for the Registro screen — the movements log.
 *
 * `useMovements` hits repositories, so it is mocked with a realistic snapshot
 * (every field the screen destructures). The screen owns its own date/period
 * state (default: the "day" view anchored to today), so a movement must be
 * dated today to fall inside the visible period — we use the real `todayISO`.
 */

import { type Movement } from '@/core/finance';
import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';
import { todayISO } from '@/utils/dates';

import type { UseMovementsResult } from '../hooks/use-movements';
import { RegistroScreen } from './registro-screen';

const mockUseMovements = jest.fn<UseMovementsResult, []>();

jest.mock('../hooks/use-movements', () => ({
  __esModule: true,
  useMovements: () => mockUseMovements(),
}));

const todaysMovement: Movement = {
  id: 'mov-1',
  dateISO: todayISO(),
  type: 'expense',
  categoryId: 'alimentacion',
  concept: 'Compra semanal',
  amountCents: 4500,
  status: 'paid',
};

function movementsResult(overrides: Partial<UseMovementsResult> = {}): UseMovementsResult {
  return {
    movements: [todaysMovement],
    debts: [],
    loading: false,
    save: jest.fn(async () => {}),
    saveWithRecurrence: jest.fn(async () => {}),
    endRecurrence: jest.fn(async () => {}),
    remove: jest.fn(async () => {}),
    isOverBudget: jest.fn(() => false),
    ...overrides,
  };
}

describe('RegistroScreen', () => {
  beforeEach(() => {
    mockUseMovements.mockReturnValue(movementsResult());
  });

  it('renders the header, the add button and today\'s movement row', () => {
    renderWithProviders(<RegistroScreen />);

    expect(screen.getByText('Registro')).toBeOnTheScreen();
    expect(screen.getByText('Añadir movimiento')).toBeOnTheScreen();

    // The movement in the visible (today) period is listed by its concept.
    expect(screen.getByText('Compra semanal')).toBeOnTheScreen();
  });

  it('tapping "Añadir movimiento" opens the new-movement form', () => {
    renderWithProviders(<RegistroScreen />);

    fireEvent.press(screen.getByText('Añadir movimiento'));

    // The form heading and its fields appear.
    expect(screen.getByText('Nuevo movimiento')).toBeOnTheScreen();
    expect(screen.getByText('Concepto')).toBeOnTheScreen();
    expect(screen.getByText('Importe')).toBeOnTheScreen();
  });

  it('shows the empty state when there are no movements at all', () => {
    mockUseMovements.mockReturnValue(movementsResult({ movements: [] }));

    renderWithProviders(<RegistroScreen />);

    expect(screen.getByText('Sin movimientos')).toBeOnTheScreen();
  });
});
