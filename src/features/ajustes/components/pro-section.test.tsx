import { fireEvent, renderWithProviders, screen, waitFor } from '@/test/test-utils';

import { ProSection } from './pro-section';

const mockOpenPaywall = jest.fn();
jest.mock('@/hooks/use-paywall', () => ({
  __esModule: true,
  usePaywall: () => ({ visible: false, open: mockOpenPaywall, close: jest.fn() }),
}));

let mockIsPro = false;
let mockCanRedeem = true;
const mockRestore = jest.fn();
const mockRedeem = jest.fn();
jest.mock('@/hooks/use-entitlement', () => ({
  __esModule: true,
  useEntitlement: () => ({
    isPro: mockIsPro,
    ready: true,
    product: null,
    canRedeem: mockCanRedeem,
    purchase: jest.fn(),
    restore: mockRestore,
    redeem: mockRedeem,
    refresh: jest.fn(),
  }),
}));

describe('ProSection', () => {
  beforeEach(() => {
    mockOpenPaywall.mockClear();
    mockRestore.mockReset();
    mockRedeem.mockReset();
    mockIsPro = false;
    mockCanRedeem = true;
  });

  it('upsells a free user and opens the paywall on tap', () => {
    renderWithProviders(<ProSection />);
    expect(screen.getByText(/Hazte Pro/)).toBeOnTheScreen();

    fireEvent.press(screen.getByLabelText('Hazte Pro'));
    expect(mockOpenPaywall).toHaveBeenCalledTimes(1);
  });

  it('confirms the active state for a Pro user (no upsell)', () => {
    mockIsPro = true;
    renderWithProviders(<ProSection />);
    expect(screen.getByText(/COOPER Pro activo/)).toBeOnTheScreen();
    expect(screen.queryByLabelText('Hazte Pro')).toBeNull();
  });

  it('restores a purchase and reports the result', async () => {
    mockRestore.mockResolvedValue('restored');
    renderWithProviders(<ProSection />);

    fireEvent.press(screen.getByLabelText('Restaurar compra'));
    await waitFor(() => expect(mockRestore).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('COOPER Pro restaurado.')).toBeOnTheScreen();
  });

  it('reports when there is no previous purchase to restore', async () => {
    mockRestore.mockResolvedValue('none');
    renderWithProviders(<ProSection />);

    fireEvent.press(screen.getByLabelText('Restaurar compra'));
    await waitFor(() => expect(mockRestore).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('No encontramos ninguna compra previa.')).toBeOnTheScreen();
  });

  it('opens the App Store redemption sheet and explains what happens next', async () => {
    mockRedeem.mockResolvedValue('opened');
    renderWithProviders(<ProSection />);

    fireEvent.press(screen.getByLabelText('Canjear código'));
    await waitFor(() => expect(mockRedeem).toHaveBeenCalledTimes(1));
    // Never claims the code worked — Apple reports no outcome.
    expect(await screen.findByText(/COOPER Pro se activa solo/)).toBeOnTheScreen();
  });

  it('reports when the redemption sheet cannot be opened', async () => {
    mockRedeem.mockResolvedValue('unavailable');
    renderWithProviders(<ProSection />);

    fireEvent.press(screen.getByLabelText('Canjear código'));
    await waitFor(() => expect(mockRedeem).toHaveBeenCalledTimes(1));
    expect(
      await screen.findByText('No se pudo abrir el canje de códigos. Inténtalo de nuevo.'),
    ).toBeOnTheScreen();
  });

  it('drops the "enter your code" line once the redeemed code makes the user Pro', async () => {
    mockRedeem.mockResolvedValue('opened');
    const view = renderWithProviders(<ProSection />);

    fireEvent.press(screen.getByLabelText('Canjear código'));
    expect(await screen.findByText(/COOPER Pro se activa solo/)).toBeOnTheScreen();

    // The grant lands out of band through the purchase listener.
    mockIsPro = true;
    view.rerender(<ProSection />);

    expect(screen.getByText(/COOPER Pro activo/)).toBeOnTheScreen();
    // Telling a Pro user to go redeem a code contradicts the header above it.
    expect(screen.queryByText(/COOPER Pro se activa solo/)).toBeNull();
  });

  it('keeps the restore receipt visible for a Pro user', async () => {
    mockRestore.mockResolvedValue('restored');
    const view = renderWithProviders(<ProSection />);

    fireEvent.press(screen.getByLabelText('Restaurar compra'));
    await waitFor(() => expect(mockRestore).toHaveBeenCalledTimes(1));

    mockIsPro = true;
    view.rerender(<ProSection />);
    // Past-tense receipt, not an instruction — it belongs next to the header.
    expect(screen.getByText('COOPER Pro restaurado.')).toBeOnTheScreen();
  });

  it('hides redeeming from a Pro user and where the platform cannot do it', () => {
    mockIsPro = true;
    const pro = renderWithProviders(<ProSection />);
    expect(screen.queryByLabelText('Canjear código')).toBeNull();
    pro.unmount();

    mockIsPro = false;
    mockCanRedeem = false;
    renderWithProviders(<ProSection />);
    expect(screen.queryByLabelText('Canjear código')).toBeNull();
    // Restore stays: Apple requires it regardless.
    expect(screen.getByLabelText('Restaurar compra')).toBeOnTheScreen();
  });
});
