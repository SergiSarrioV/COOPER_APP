import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { ConverterButton } from './converter-button';

// The converter sheet and the paywall both live in the root layout and connect
// to this button through context horizontals; in isolation we stub the hooks so
// the tap is observable (the real default context values are inert no-ops).
const mockOpenConverter = jest.fn();
jest.mock('@/hooks/use-converter-sheet', () => ({
  __esModule: true,
  useConverterSheet: () => ({ visible: false, open: mockOpenConverter, close: jest.fn() }),
}));

const mockOpenPaywall = jest.fn();
jest.mock('@/hooks/use-paywall', () => ({
  __esModule: true,
  usePaywall: () => ({ visible: false, open: mockOpenPaywall, close: jest.fn() }),
}));

let mockIsPro = true;
jest.mock('@/hooks/use-entitlement', () => ({
  __esModule: true,
  useEntitlement: () => ({
    isPro: mockIsPro,
    ready: true,
    product: null,
    purchase: jest.fn(),
    restore: jest.fn(),
    refresh: jest.fn(),
  }),
}));

describe('ConverterButton', () => {
  beforeEach(() => {
    mockOpenConverter.mockClear();
    mockOpenPaywall.mockClear();
    mockIsPro = true;
  });

  it('exposes a labeled button that names the converter', () => {
    renderWithProviders(<ConverterButton />);
    expect(screen.getByLabelText('Abrir el conversor de divisas')).toBeOnTheScreen();
  });

  it('opens the converter sheet when a Pro user taps it', () => {
    renderWithProviders(<ConverterButton />);

    fireEvent.press(screen.getByRole('button'));
    expect(mockOpenConverter).toHaveBeenCalledTimes(1);
    expect(mockOpenPaywall).not.toHaveBeenCalled();
  });

  it('opens the paywall instead when a free user taps it (the converter is Pro)', () => {
    mockIsPro = false;
    renderWithProviders(<ConverterButton />);

    fireEvent.press(screen.getByRole('button'));
    expect(mockOpenPaywall).toHaveBeenCalledTimes(1);
    expect(mockOpenConverter).not.toHaveBeenCalled();
  });
});
