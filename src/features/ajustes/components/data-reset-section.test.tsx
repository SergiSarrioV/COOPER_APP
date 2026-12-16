import { Alert } from 'react-native';

import { wipeAllData } from '@/data/reset-repository';
import { act, fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { DataResetSection } from './data-reset-section';

// reset-repository composes every store's clear* — real device I/O. Mock the
// single entry point so we can assert it is called only after confirmation.
// (jest.mock is hoisted above the import above, so `wipeAllData` is the mock.)
jest.mock('@/data/reset-repository', () => ({
  __esModule: true,
  wipeAllData: jest.fn(async () => {}),
}));

const wipe = wipeAllData as jest.MockedFunction<typeof wipeAllData>;

beforeEach(() => {
  wipe.mockClear();
});

describe('DataResetSection', () => {
  it('renders the compact destructive action', () => {
    renderWithProviders(<DataResetSection />);

    expect(screen.getByText('Borrar datos')).toBeOnTheScreen();
    expect(screen.getByText('Borrar todos los datos')).toBeOnTheScreen();
    expect(screen.queryByText(/Elimina tus movimientos/)).toBeNull();
    expect(screen.queryByText(/Haz una copia de seguridad antes/)).toBeNull();
  });

  it('confirms through a native alert before wiping (no wipe on the first tap)', () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    renderWithProviders(<DataResetSection />);

    fireEvent.press(screen.getByLabelText('Borrar todos los datos'));

    // Tapping the row only opens the confirmation; nothing is wiped yet.
    expect(alertSpy).toHaveBeenCalledWith(
      '¿Borrar todos los datos?',
      expect.stringMatching(/Esta acción no se puede deshacer/),
      expect.any(Array),
    );
    expect(wipe).not.toHaveBeenCalled();
    alertSpy.mockRestore();
  });

  it('wipes and confirms only when the destructive alert button is chosen', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    renderWithProviders(<DataResetSection />);

    fireEvent.press(screen.getByLabelText('Borrar todos los datos'));

    const buttons = alertSpy.mock.calls[0][2] ?? [];
    const destructive = buttons.find((b) => b.style === 'destructive');
    await act(async () => {
      destructive?.onPress?.();
    });

    expect(wipe).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Datos borrados. Empiezas de cero.')).toBeOnTheScreen();
    alertSpy.mockRestore();
  });
});
