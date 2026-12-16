import { openBrowserAsync } from 'expo-web-browser';

import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { ExternalLink } from './external-link';

// expo-web-browser is not in the global harness: stub the in-app browser so the
// "open link" side effect is observable without touching native code.
jest.mock('expo-web-browser', () => ({
  __esModule: true,
  openBrowserAsync: jest.fn(async () => ({ type: 'opened' })),
  WebBrowserPresentationStyle: { AUTOMATIC: 'automatic' },
}));

const HREF = 'https://cooper.finance';

describe('ExternalLink', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders as a tappable link showing its label', () => {
    renderWithProviders(<ExternalLink href={HREF}>Ver la web</ExternalLink>);

    expect(screen.getByText('Ver la web')).toBeOnTheScreen();
    expect(screen.getByRole('link')).toBeOnTheScreen();
  });

  it('opens the href in the in-app browser instead of leaving the app', () => {
    renderWithProviders(<ExternalLink href={HREF}>Ver la web</ExternalLink>);

    // The link's own navigation is prevented; we open the in-app browser.
    const preventDefault = jest.fn();
    fireEvent.press(screen.getByRole('link'), { preventDefault });

    expect(preventDefault).toHaveBeenCalled();
    expect(openBrowserAsync).toHaveBeenCalledWith(HREF, {
      presentationStyle: 'automatic',
    });
  });
});
