/**
 * Smoke test for the currency Converter screen.
 *
 * `useFx` performs the ECB fetch/cache, so it is mocked. Two states are worth
 * covering: a cached rate (the conversion result appears) and the cold-start
 * "no rates ever downloaded" state (the user types a manual rate).
 */

import { type FxSeries } from '@/core/fx';
import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { ConverterScreen } from './converter-screen';

const mockUseFx = jest.fn();

jest.mock('@/hooks/use-fx', () => ({
  __esModule: true,
  useFx: () => mockUseFx(),
}));

/** One ECB day with an EUR→NOK rate — enough for the EUR→NOK default pair. */
const seriesWithNok: FxSeries = {
  base: 'EUR',
  days: [{ dateISO: '2026-07-13', rates: { NOK: 11.5, USD: 1.1 } }],
};

describe('ConverterScreen', () => {
  it('renders the header, the amount field and the conversion result from a cached rate', () => {
    mockUseFx.mockReturnValue({
      loading: false,
      series: seriesWithNok,
      stale: false,
      manual: null,
      saveManual: jest.fn(async () => {}),
    });

    renderWithProviders(<ConverterScreen onClose={jest.fn()} />);

    expect(screen.getByText('Conversor de divisas')).toBeOnTheScreen();
    expect(screen.getByText('Importe')).toBeOnTheScreen();
    expect(screen.getByText('De')).toBeOnTheScreen();
    expect(screen.getByText('A')).toBeOnTheScreen();

    // The result card with the dated 1-EUR-to-NOK rate line.
    expect(screen.getByText('Resultado')).toBeOnTheScreen();
    expect(screen.getByText(/11,50 NOK/)).toBeOnTheScreen();
  });

  it('calls onClose when the close chip is pressed', () => {
    const onClose = jest.fn();
    mockUseFx.mockReturnValue({
      loading: false,
      series: seriesWithNok,
      stale: false,
      manual: null,
      saveManual: jest.fn(async () => {}),
    });

    renderWithProviders(<ConverterScreen onClose={onClose} />);

    fireEvent.press(screen.getByText('Cerrar'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('offers the manual-rate entry when nothing was ever downloaded, and saves it', () => {
    const saveManual = jest.fn(async () => {});
    mockUseFx.mockReturnValue({
      loading: false,
      series: null,
      stale: false,
      manual: null,
      saveManual,
    });

    renderWithProviders(<ConverterScreen onClose={jest.fn()} />);

    // The cold-start prompt (offline + no cached rates).
    expect(screen.getByText('Aún no hay tipos de cambio')).toBeOnTheScreen();

    fireEvent.changeText(screen.getByLabelText(/Tipo EUR/), '11,13');
    fireEvent.press(screen.getByText('Usar este tipo'));

    expect(saveManual).toHaveBeenCalledWith(
      expect.objectContaining({ from: 'EUR', to: 'NOK', rate: 11.13 }),
    );
  });
});
