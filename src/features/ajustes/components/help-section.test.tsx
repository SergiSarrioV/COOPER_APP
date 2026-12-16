import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { HelpSection } from './help-section';

// The global settings mock returns a fresh jest.fn per call, so it can't be
// asserted on. Re-mock use-settings here with a STABLE setOnboardingDone spy
// (still reading the shared test settings so the theme keeps working), which
// is the section's only handler.
const mockSetOnboardingDone = jest.fn(async () => {});

jest.mock('@/hooks/use-settings', () => ({
  __esModule: true,
  useSettings: () => ({
    settings: globalThis.__COOPER_TEST_SETTINGS__,
    ready: true,
    setOnboardingDone: mockSetOnboardingDone,
    setCurrency: jest.fn(),
    setThemeMode: jest.fn(),
    setLanguage: jest.fn(),
    setBiometricLock: jest.fn(),
    setCloseReminder: jest.fn(),
    setSecondaryCurrency: jest.fn(),
    setSavingsCardPin: jest.fn(),
    reload: jest.fn(),
  }),
  SettingsProvider: ({ children }: { children: React.ReactNode }) => children,
}));

beforeEach(() => {
  mockSetOnboardingDone.mockClear();
});

describe('HelpSection', () => {
  it('renders the compact "replay intro" row', () => {
    renderWithProviders(<HelpSection />);

    expect(screen.getByText('Ayuda')).toBeOnTheScreen();
    expect(screen.getByText('Ver introducción')).toBeOnTheScreen();
    expect(
      screen.queryByText('Vuelve a ver las cuatro pantallas de bienvenida con el método de COOPER.'),
    ).toBeNull();
  });

  it('re-arms the onboarding gate when tapped (onboardingDone → false)', () => {
    renderWithProviders(<HelpSection />);

    fireEvent.press(screen.getByRole('button'));

    expect(mockSetOnboardingDone).toHaveBeenCalledWith(false);
  });
});
