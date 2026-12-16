import { Text } from 'react-native';

import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { Collapsible } from './collapsible';

describe('Collapsible', () => {
  it('shows the title but hides its content until opened', () => {
    renderWithProviders(
      <Collapsible title="Detalles">
        <Text>contenido oculto</Text>
      </Collapsible>,
    );

    expect(screen.getByText('Detalles')).toBeOnTheScreen();
    // Collapsed by default: the body is not in the tree.
    expect(screen.queryByText('contenido oculto')).toBeNull();
  });

  it('reveals its content when the header is pressed', () => {
    renderWithProviders(
      <Collapsible title="Detalles">
        <Text>contenido oculto</Text>
      </Collapsible>,
    );

    fireEvent.press(screen.getByText('Detalles'));
    expect(screen.getByText('contenido oculto')).toBeOnTheScreen();
  });

  it('toggles the content closed again on a second press', () => {
    renderWithProviders(
      <Collapsible title="Detalles">
        <Text>contenido oculto</Text>
      </Collapsible>,
    );

    fireEvent.press(screen.getByText('Detalles'));
    expect(screen.getByText('contenido oculto')).toBeOnTheScreen();

    fireEvent.press(screen.getByText('Detalles'));
    expect(screen.queryByText('contenido oculto')).toBeNull();
  });
});
