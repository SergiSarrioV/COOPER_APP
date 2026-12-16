import { Text } from 'react-native';

import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { ProGate } from './pro-gate';

const mockOpenPaywall = jest.fn();
jest.mock('@/hooks/use-paywall', () => ({
  __esModule: true,
  usePaywall: () => ({ visible: false, open: mockOpenPaywall, close: jest.fn() }),
}));

let mockIsPro = false;
let mockReady = true;
jest.mock('@/hooks/use-entitlement', () => ({
  __esModule: true,
  useEntitlement: () => ({
    isPro: mockIsPro,
    ready: mockReady,
    product: null,
    purchase: jest.fn(),
    restore: jest.fn(),
    refresh: jest.fn(),
  }),
}));

describe('ProGate', () => {
  beforeEach(() => {
    mockOpenPaywall.mockClear();
    mockIsPro = false;
    mockReady = true;
  });

  it('renders the children when the user is Pro', () => {
    mockIsPro = true;
    renderWithProviders(
      <ProGate>
        <Text>Contenido Pro</Text>
      </ProGate>,
    );
    expect(screen.getByText('Contenido Pro')).toBeOnTheScreen();
    expect(screen.queryByText('Ver COOPER Pro')).toBeNull();
  });

  it('renders the teaser instead of the children when locked', () => {
    renderWithProviders(
      <ProGate title="Función X" body="Cuerpo X">
        <Text>Contenido Pro</Text>
      </ProGate>,
    );
    expect(screen.queryByText('Contenido Pro')).toBeNull();
    expect(screen.getByText('Función X')).toBeOnTheScreen();
    expect(screen.getByText('Ver COOPER Pro')).toBeOnTheScreen();
  });

  it('opens the paywall when the teaser is tapped', () => {
    renderWithProviders(
      <ProGate>
        <Text>Contenido Pro</Text>
      </ProGate>,
    );
    fireEvent.press(screen.getByRole('button'));
    expect(mockOpenPaywall).toHaveBeenCalledTimes(1);
  });

  it('renders nothing until the entitlement is ready (no flash)', () => {
    mockReady = false;
    renderWithProviders(
      <ProGate title="Función X">
        <Text>Contenido Pro</Text>
      </ProGate>,
    );
    expect(screen.queryByText('Contenido Pro')).toBeNull();
    expect(screen.queryByText('Ver COOPER Pro')).toBeNull();
    expect(screen.queryByText('Función X')).toBeNull();
  });
});
