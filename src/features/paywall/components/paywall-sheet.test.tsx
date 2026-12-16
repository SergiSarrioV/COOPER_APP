import { Alert } from 'react-native';

import { fireEvent, renderWithProviders, screen, waitFor } from '@/test/test-utils';

import { PaywallSheet } from './paywall-sheet';

const mockClose = jest.fn();
jest.mock('@/hooks/use-paywall', () => ({
  __esModule: true,
  usePaywall: () => ({ visible: true, open: jest.fn(), close: mockClose }),
}));

let mockIsPro = false;
let mockCanRedeem = true;
const mockPurchase = jest.fn();
const mockRestore = jest.fn();
const mockRedeem = jest.fn();
jest.mock('@/hooks/use-entitlement', () => ({
  __esModule: true,
  useEntitlement: () => ({
    isPro: mockIsPro,
    ready: true,
    product: { id: 'com.sergisarrio.cooper.pro', displayPrice: '4,99 €', title: 'COOPER Pro' },
    canRedeem: mockCanRedeem,
    purchase: mockPurchase,
    restore: mockRestore,
    redeem: mockRedeem,
    refresh: jest.fn(),
  }),
}));

describe('PaywallSheet', () => {
  beforeEach(() => {
    mockClose.mockClear();
    mockPurchase.mockReset();
    mockRestore.mockReset();
    mockRedeem.mockReset();
    mockIsPro = false;
    mockCanRedeem = true;
  });

  it('lists the Pro benefits and the store-localized price', () => {
    renderWithProviders(<PaywallSheet />);
    expect(screen.getByText('Presupuestos automáticos 50/30/20')).toBeOnTheScreen();
    expect(screen.getByText('Desbloquear por 4,99 €')).toBeOnTheScreen();
  });

  it('completes a purchase and closes the sheet', async () => {
    mockPurchase.mockResolvedValue('success');
    renderWithProviders(<PaywallSheet />);

    fireEvent.press(screen.getByLabelText('Desbloquear por 4,99 €'));
    await waitFor(() => expect(mockPurchase).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(mockClose).toHaveBeenCalledTimes(1));
  });

  it('keeps the sheet open when the user cancels the purchase', async () => {
    mockPurchase.mockResolvedValue('cancelled');
    renderWithProviders(<PaywallSheet />);

    fireEvent.press(screen.getByLabelText('Desbloquear por 4,99 €'));
    await waitFor(() => expect(mockPurchase).toHaveBeenCalledTimes(1));
    expect(mockClose).not.toHaveBeenCalled();
  });

  it('restores a previous purchase and closes', async () => {
    mockRestore.mockResolvedValue('restored');
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    renderWithProviders(<PaywallSheet />);

    fireEvent.press(screen.getByLabelText('Restaurar compra'));
    await waitFor(() => expect(mockRestore).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(mockClose).toHaveBeenCalledTimes(1));
    alertSpy.mockRestore();
  });

  it("opens the redemption sheet silently — Apple's sheet is the feedback", async () => {
    mockRedeem.mockResolvedValue('opened');
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    renderWithProviders(<PaywallSheet />);

    fireEvent.press(screen.getByLabelText('Canjear código'));
    await waitFor(() => expect(mockRedeem).toHaveBeenCalledTimes(1));
    expect(alertSpy).not.toHaveBeenCalled();
    // The sheet stays open: a redemption we cannot observe must not close it.
    expect(mockClose).not.toHaveBeenCalled();
    alertSpy.mockRestore();
  });

  it('alerts when the redemption sheet is unavailable', async () => {
    mockRedeem.mockResolvedValue('unavailable');
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    renderWithProviders(<PaywallSheet />);

    fireEvent.press(screen.getByLabelText('Canjear código'));
    await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('No se pudo abrir', expect.any(String)));
    alertSpy.mockRestore();
  });

  it('hides the redeem link where the platform cannot redeem', () => {
    mockCanRedeem = false;
    renderWithProviders(<PaywallSheet />);
    expect(screen.queryByLabelText('Canjear código')).toBeNull();
    expect(screen.getByLabelText('Restaurar compra')).toBeOnTheScreen();
  });

  it('stops selling once an out-of-band grant makes the user Pro', () => {
    mockIsPro = true;
    renderWithProviders(<PaywallSheet />);
    expect(screen.getByText(/COOPER Pro activo/)).toBeOnTheScreen();
    expect(screen.queryByLabelText('Desbloquear por 4,99 €')).toBeNull();
    expect(screen.queryByLabelText('Canjear código')).toBeNull();
  });
});
