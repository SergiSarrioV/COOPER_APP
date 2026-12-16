import { Text } from 'react-native';

import { renderWithProviders, screen } from '@/test/test-utils';

import { Entrance } from './entrance';

describe('Entrance', () => {
  it('renders its children (the animation is transparent to content)', () => {
    renderWithProviders(
      <Entrance>
        <Text>tarjeta</Text>
      </Entrance>,
    );
    expect(screen.getByText('tarjeta')).toBeOnTheScreen();
  });

  it('forwards view props through the animated wrapper', () => {
    renderWithProviders(<Entrance testID="card" index={2} accessibilityLabel="fila" />);
    expect(screen.getByTestId('card')).toBeOnTheScreen();
    expect(screen.getByLabelText('fila')).toBeOnTheScreen();
  });
});
