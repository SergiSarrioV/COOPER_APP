/**
 * Smoke test for the Ajustes screen.
 */

import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { AjustesScreen } from './ajustes-screen';

const mockSetCurrency = jest.fn(async () => {});

jest.mock('@/hooks/use-currency', () => ({
  __esModule: true,
  useCurrency: () => ({ currency: 'EUR', setCurrency: mockSetCurrency }),
}));

jest.mock('../components/secondary-currency-section', () => ({
  __esModule: true,
  SecondaryCurrencySection: () => null,
}));
jest.mock('../components/device-section', () => ({
  __esModule: true,
  DeviceSection: () => null,
}));
jest.mock('../components/backup-section', () => ({
  __esModule: true,
  BackupSection: () => null,
}));
jest.mock('../components/help-section', () => ({
  __esModule: true,
  HelpSection: () => null,
}));
jest.mock('../components/data-reset-section', () => ({
  __esModule: true,
  DataResetSection: () => null,
}));

describe('AjustesScreen', () => {
  beforeEach(() => {
    mockSetCurrency.mockClear();
  });

  it('renders grouped Apariencia and Dinero sections', () => {
    renderWithProviders(<AjustesScreen />);

    expect(screen.getByText('Ajustes')).toBeOnTheScreen();
    expect(screen.getByText('Apariencia')).toBeOnTheScreen();
    expect(screen.getByText('Dinero')).toBeOnTheScreen();

    expect(screen.getByText('Oscuro')).toBeOnTheScreen();
    expect(screen.getByText('Claro')).toBeOnTheScreen();
    expect(screen.getByText('Español')).toBeOnTheScreen();
    expect(screen.getByText('English')).toBeOnTheScreen();
  });

  it('picking a currency from the picker calls the currency setter', () => {
    renderWithProviders(<AjustesScreen />);

    fireEvent.press(screen.getByLabelText('Moneda: Euro'));
    fireEvent.press(screen.getByText('Dólar estadounidense'));

    expect(mockSetCurrency).toHaveBeenCalledWith('USD');
  });
});
