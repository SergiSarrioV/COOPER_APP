import * as LocalAuthentication from 'expo-local-authentication';

import { fireEvent, renderWithProviders, screen, waitFor } from '@/test/test-utils';

import { AppLock } from './app-lock';

// Not in the global harness: the biometric prompt. Stub it so we control the
// auth result the "unlock" flow observes.
jest.mock('expo-local-authentication', () => ({
  __esModule: true,
  authenticateAsync: jest.fn(),
}));

const mockAuthenticate = LocalAuthentication.authenticateAsync as jest.Mock;

describe('AppLock', () => {
  beforeEach(() => {
    mockAuthenticate.mockReset();
    // Default: the prompt never resolves, so the auto-prompt on mount leaves
    // the lock screen untouched for the render assertions.
    mockAuthenticate.mockReturnValue(new Promise(() => {}));
  });

  it('renders nothing when the biometric lock is off', () => {
    // Default test settings have biometricLock: false.
    renderWithProviders(<AppLock />);
    // The gate is transparent: no cover, no lock UI over the app.
    expect(screen.queryByText('COOPER está bloqueado')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('covers the app with the lock screen when the lock is on', () => {
    renderWithProviders(<AppLock />, { settings: { biometricLock: true } });

    expect(screen.getByText('COOPER está bloqueado')).toBeOnTheScreen();
    expect(screen.getByText('Desbloquear')).toBeOnTheScreen();
    // No failure yet, so the retry hint is absent.
    expect(
      screen.queryByText('No hemos podido verificar tu identidad. Vuelve a intentarlo.'),
    ).toBeNull();
  });

  it('reveals the app after a successful unlock', async () => {
    mockAuthenticate.mockResolvedValue({ success: true });
    renderWithProviders(<AppLock />, { settings: { biometricLock: true } });

    fireEvent.press(screen.getByRole('button'));

    await waitFor(() => expect(screen.queryByText('COOPER está bloqueado')).toBeNull());
  });

  it('shows the retry hint when authentication fails', async () => {
    mockAuthenticate.mockResolvedValue({ success: false });
    renderWithProviders(<AppLock />, { settings: { biometricLock: true } });

    fireEvent.press(screen.getByRole('button'));

    await waitFor(() =>
      expect(
        screen.getByText('No hemos podido verificar tu identidad. Vuelve a intentarlo.'),
      ).toBeOnTheScreen(),
    );
    // Still locked and offering another try.
    expect(screen.getByText('COOPER está bloqueado')).toBeOnTheScreen();
  });
});
