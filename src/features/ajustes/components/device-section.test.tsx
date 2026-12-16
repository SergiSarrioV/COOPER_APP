import * as LocalAuthentication from 'expo-local-authentication';

import { renderWithProviders, screen } from '@/test/test-utils';

import { DeviceSection } from './device-section';

jest.mock('expo-local-authentication', () => ({
  __esModule: true,
  hasHardwareAsync: jest.fn(async () => true),
  supportedAuthenticationTypesAsync: jest.fn(async () => [2]),
  isEnrolledAsync: jest.fn(async () => true),
  AuthenticationType: { FINGERPRINT: 1, FACIAL_RECOGNITION: 2, IRIS: 3 },
}));

jest.mock('@/data/close-reminder-repository', () => ({
  __esModule: true,
  enableCloseReminder: jest.fn(async () => true),
  disableCloseReminder: jest.fn(async () => {}),
}));

const hasHardware = LocalAuthentication.hasHardwareAsync as jest.Mock;
const supportedTypes = LocalAuthentication.supportedAuthenticationTypesAsync as jest.Mock;
const isEnrolled = LocalAuthentication.isEnrolledAsync as jest.Mock;

beforeEach(() => {
  hasHardware.mockResolvedValue(true);
  supportedTypes.mockResolvedValue([2]);
  isEnrolled.mockResolvedValue(true);
});

describe('DeviceSection', () => {
  it('shows Face ID lock and the close reminder in one card', async () => {
    renderWithProviders(<DeviceSection />, { settings: { biometricLock: true } });

    expect(await screen.findByText('Dispositivo')).toBeOnTheScreen();
    expect(screen.getByText('Bloquear con Face ID')).toBeOnTheScreen();
    expect(screen.getByText('Aviso de cierre de mes')).toBeOnTheScreen();
    expect(screen.getAllByRole('switch')).toHaveLength(2);
    expect(screen.queryByText(/Pide Face ID/)).toBeNull();
    expect(screen.queryByText(/Una notificación el día 1/)).toBeNull();
  });

  it('explains when the device has no biometric hardware', async () => {
    hasHardware.mockResolvedValue(false);
    renderWithProviders(<DeviceSection />);

    expect(await screen.findByText(/no tiene Face ID ni Touch ID/)).toBeOnTheScreen();
    expect(screen.getByText('Aviso de cierre de mes')).toBeOnTheScreen();
  });
});
