import DateTimePicker from '@react-native-community/datetimepicker';

import { formatDayShort } from '@/utils/dates';
import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { DatePickerButton } from './date-picker-button';

const DATE = '2026-07-13';

describe('DatePickerButton', () => {
  it('shows the selected day on the calendar chip', () => {
    renderWithProviders(<DatePickerButton dateISO={DATE} onSelect={() => {}} />);

    expect(screen.getByText(formatDayShort(DATE, 'es'))).toBeOnTheScreen();
    // The chip announces its purpose; the picker sheet is still closed.
    expect(screen.getByLabelText('Elegir fecha')).toBeOnTheScreen();
    expect(screen.queryByText('Listo')).toBeNull();
  });

  it('opens the picker sheet when the chip is tapped', () => {
    renderWithProviders(<DatePickerButton dateISO={DATE} onSelect={() => {}} />);

    fireEvent.press(screen.getByLabelText('Elegir fecha'));

    // The sheet shows its title (visible text) and the confirm control.
    expect(screen.getByText('Listo')).toBeOnTheScreen();
    expect(screen.getByLabelText('Cerrar el calendario')).toBeOnTheScreen();
  });

  it('reports the picked day as an ISO date', () => {
    const onSelect = jest.fn();
    renderWithProviders(<DatePickerButton dateISO={DATE} onSelect={onSelect} />);

    fireEvent.press(screen.getByLabelText('Elegir fecha'));
    // The native picker fires a "set" change with the chosen Date.
    fireEvent(screen.UNSAFE_getByType(DateTimePicker), 'change', { type: 'set' }, new Date(2026, 6, 20));

    expect(onSelect).toHaveBeenCalledWith('2026-07-20');
  });

  it('does not select anything when the picker is dismissed', () => {
    const onSelect = jest.fn();
    renderWithProviders(<DatePickerButton dateISO={DATE} onSelect={onSelect} />);

    fireEvent.press(screen.getByLabelText('Elegir fecha'));
    fireEvent(screen.UNSAFE_getByType(DateTimePicker), 'change', { type: 'dismissed' }, undefined);

    expect(onSelect).not.toHaveBeenCalled();
  });
});
