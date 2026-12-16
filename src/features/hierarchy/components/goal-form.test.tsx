import type { Goal } from '@/core/goals';
import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { GoalForm } from './goal-form';

describe('GoalForm', () => {
  it('saves a new goal with name and target parsed to integer cents', () => {
    const onSave = jest.fn();
    renderWithProviders(
      <GoalForm initialGoal={null} availableCents={100_000} onSave={onSave} onCancel={() => {}} />,
    );

    expect(screen.getByText('Nueva meta')).toBeOnTheScreen();

    fireEvent.changeText(screen.getByLabelText('Nombre'), 'Viaje a Japón');
    // "1000" € → 100000 cents.
    fireEvent.changeText(screen.getByLabelText('Cifra objetivo'), '1000');
    fireEvent.press(screen.getByText('Guardar'));

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Viaje a Japón',
        targetCents: 100_000,
        assignedCents: 0,
        achieved: false,
      }),
    );
  });

  it('blocks the save and flags the missing name and target', () => {
    const onSave = jest.fn();
    renderWithProviders(
      <GoalForm initialGoal={null} availableCents={100_000} onSave={onSave} onCancel={() => {}} />,
    );

    fireEvent.press(screen.getByText('Guardar'));

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText('Ponle un nombre a tu meta.')).toBeOnTheScreen();
    expect(screen.getByText('Indica cuánto quieres reunir.')).toBeOnTheScreen();
  });

  it('warns softly (never blocks) when assigning more than is unassigned', () => {
    renderWithProviders(
      <GoalForm initialGoal={null} availableCents={10_000} onSave={() => {}} onCancel={() => {}} />,
    );

    // 200,00 € assigned against only 100,00 € unassigned.
    fireEvent.changeText(screen.getByLabelText('Ya apartado · opcional'), '200');

    expect(screen.getByText('Más de lo sin asignar. Puedes guardarlo igual.')).toBeOnTheScreen();
  });

  it('prefills and retitles the editor for an existing goal', () => {
    const goal: Goal = {
      id: 'g1',
      name: 'Portátil',
      targetCents: 150_000,
      assignedCents: 30_000,
      dueMonthKey: null,
      achieved: false,
      updatedAt: '2026-07-01T00:00:00.000Z',
    };
    renderWithProviders(
      <GoalForm initialGoal={goal} availableCents={50_000} onSave={() => {}} onCancel={() => {}} />,
    );

    expect(screen.getByText('Editar meta')).toBeOnTheScreen();
    expect(screen.getByDisplayValue('Portátil')).toBeOnTheScreen();
  });
});
