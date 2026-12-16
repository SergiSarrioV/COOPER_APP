import { router } from 'expo-router';

import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { AddMovementFab } from './add-movement-fab';

describe('AddMovementFab', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the quick-add button with its Spanish accessibility label', () => {
    renderWithProviders(<AddMovementFab />);
    expect(screen.getByRole('button', { name: 'Añadir movimiento' })).toBeOnTheScreen();
  });

  it('opens the Registro tab with the new-movement form when tapped', () => {
    renderWithProviders(<AddMovementFab />);

    fireEvent.press(screen.getByLabelText('Añadir movimiento'));

    // Navigates to Registro carrying a fresh `add` nonce so the form opens.
    expect(router.navigate).toHaveBeenCalledWith(
      expect.objectContaining({
        pathname: '/registro',
        params: expect.objectContaining({ add: expect.any(String) }),
      }),
    );
  });
});
